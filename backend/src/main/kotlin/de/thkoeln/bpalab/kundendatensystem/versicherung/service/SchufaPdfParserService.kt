package de.thkoeln.bpalab.kundendatensystem.versicherung.service

import org.apache.pdfbox.Loader
import org.apache.pdfbox.text.PDFTextStripper
import org.springframework.stereotype.Service
import kotlin.math.roundToInt

data class SchufaExtraktionResult(
    val erkannt: Boolean,
    val dokumentName: String,
    val vorname: String? = null,
    val nachname: String? = null,
    val vollstaendigerName: String? = null,
    val bonitaetsScoreBasis: Double? = null,
    val bonitaetsScore: Int? = null,
    val ausstellungsdatum: String? = null,
    val negativmerkmaleVorhanden: Boolean = false,
    val negativmerkmale: String = "Keine Angabe erkannt",
    val hinweise: List<String> = emptyList()
)

@Service
class SchufaPdfParserService {

    fun parse(
        pdfBytes: ByteArray,
        dokumentName: String,
        erwarteterVorname: String? = null,
        erwarteterNachname: String? = null
    ): SchufaExtraktionResult {
        val rawText = Loader.loadPDF(pdfBytes).use { document ->
            PDFTextStripper().getText(document)
        }

        val normalizedText = rawText
            .replace("\u00A0", " ")
            .replace("\r\n", "\n")
            .replace('\r', '\n')

        val (vorname, nachname, vollstaendigerName) = extractName(normalizedText)
        val scoreBasis = extractScoreBasis(normalizedText)
        val scoreGerundet = scoreBasis?.roundToInt()?.coerceIn(0, 100)
        val ausstellungsdatum = extractAusstellungsdatum(normalizedText)
        val (negativVorhanden, negativText) = extractNegativmerkmale(normalizedText)

        val erkannt = scoreGerundet != null
        val hinweise = buildList {
            if (!erkannt) {
                add(
                    "Kein gültiger Bonitäts-Basisscore im Dokument erkannt. Bitte prüfen Sie die Datei oder geben Sie unten einen Korrekturhinweis an."
                )
            }

            val erwartet = listOfNotNull(
                erwarteterVorname?.trim()?.ifBlank { null },
                erwarteterNachname?.trim()?.ifBlank { null }
            ).joinToString(" ")

            if (erwartet.isNotBlank() && vollstaendigerName != null &&
                !vollstaendigerName.equals(erwartet, ignoreCase = true)
            ) {
                add(
                    "Namensabweichung erkannt: Dokument lautet auf '$vollstaendigerName', im Antrag angegeben ist '$erwartet'."
                )
            }

            if (ausstellungsdatum == null) {
                add("Kein Ausstellungsdatum im Dokument erkannt.")
            }

            if (negativVorhanden) {
                add("Im Dokument ist ein Negativmerkmal vermerkt ($negativText).")
            }

            if (scoreGerundet != null && scoreGerundet in 50..79) {
                add("Mittlerer Basisscore ($scoreGerundet %): Der Antrag wird durch unser Fachteam geprüft.")
            }
        }

        return SchufaExtraktionResult(
            erkannt = erkannt,
            dokumentName = dokumentName,
            vorname = vorname,
            nachname = nachname,
            vollstaendigerName = vollstaendigerName,
            bonitaetsScoreBasis = scoreBasis,
            bonitaetsScore = scoreGerundet,
            ausstellungsdatum = ausstellungsdatum,
            negativmerkmaleVorhanden = negativVorhanden,
            negativmerkmale = negativText,
            hinweise = hinweise
        )
    }

    private fun extractName(text: String): Triple<String?, String?, String?> {
        val separateVorname = VORNAME_REGEX.find(text)?.groupValues?.get(1)?.cleanLine()
        val separateNachname = NACHNAME_REGEX.find(text)?.groupValues?.get(1)?.cleanLine()

        if (!separateVorname.isNullOrBlank() && !separateNachname.isNullOrBlank()) {
            return Triple(separateVorname, separateNachname, "$separateVorname $separateNachname")
        }

        val combined = COMBINED_NAME_REGEX.find(text)?.groupValues?.get(1)?.cleanLine()
        if (!combined.isNullOrBlank()) {
            val tokens = combined.split(Regex("\\s+")).filter { it.isNotBlank() }
            return when {
                tokens.size >= 2 -> {
                    val v = tokens.dropLast(1).joinToString(" ")
                    val n = tokens.last()
                    Triple(v, n, "$v $n")
                }
                tokens.size == 1 -> Triple(separateVorname, tokens[0], tokens[0])
                else -> Triple(null, null, null)
            }
        }

        val full = listOfNotNull(separateVorname, separateNachname).joinToString(" ").ifBlank { null }
        return Triple(separateVorname, separateNachname, full)
    }

    private fun extractScoreBasis(text: String): Double? {
        val match = SCORE_REGEX.find(text) ?: return null
        val raw = match.groupValues[1].replace(',', '.').trim()
        val parsed = raw.toDoubleOrNull() ?: return null
        return if (parsed in 0.0..100.0) parsed else null
    }

    private fun extractAusstellungsdatum(text: String): String? {
        val explicitAusstellung = AUSSTELLUNGSDATUM_REGEX.find(text)?.groupValues?.get(1)?.trim()
        if (!explicitAusstellung.isNullOrBlank()) {
            return explicitAusstellung
        }
        val labeled = LABELED_DATE_REGEX.find(text)?.groupValues?.get(1)?.trim()
        if (!labeled.isNullOrBlank()) {
            return labeled
        }
        return FALLBACK_DATE_REGEX.find(text)?.value
    }

    private fun extractNegativmerkmale(text: String): Pair<Boolean, String> {
        val explicitLine = NEGATIV_LINE_REGEX.find(text)?.groupValues?.get(1)?.cleanLine()
        val lowerLine = explicitLine?.lowercase().orEmpty()
        val searchTarget = if (lowerLine.isNotBlank()) lowerLine else text.lowercase()

        val negativeFreeMarkers = listOf(
            "keine negativmerkmale",
            "keine negativen einträge",
            "keine negativen eintraege",
            "keine zahlungsstörungen",
            "keine zahlungsstoerungen",
            "ausschließlich positive vertragsinformationen",
            "ausschliesslich positive vertragsinformationen"
        )
        if (negativeFreeMarkers.any { searchTarget.contains(it) }) {
            return false to "Keine Negativmerkmale"
        }

        val negativeFoundMarkers = listOf(
            "eintrag vorhanden",
            "zahlungsstörung",
            "zahlungsstoerung",
            "offene forderung",
            "mahnbescheid",
            "mahnverfahren",
            "insolvenz"
        )
        if (negativeFoundMarkers.any { searchTarget.contains(it) }) {
            val cleaned = explicitLine?.takeIf { it.isNotBlank() }?.take(100) ?: "Eintrag vorhanden"
            return true to cleaned
        }

        return false to (explicitLine?.takeIf { it.isNotBlank() }?.take(100) ?: "Keine Angabe erkannt")
    }

    private fun String.cleanLine(): String =
        replace(Regex("\\s+"), " ").trim().trimEnd(',', ';')

    companion object {
        private val VORNAME_REGEX = Regex(
            """(?im)^[ \t]*Vorname\s*[:\-]\s*([^\n\r]+)"""
        )
        private val NACHNAME_REGEX = Regex(
            """(?im)^[ \t]*Nachname\s*[:\-]\s*([^\n\r]+)"""
        )
        private val COMBINED_NAME_REGEX = Regex(
            """(?im)^[ \t]*(?:Name|Antragsteller(?:in)?|Auskunft\s+f[üu]r|Versicherungsnehmer(?:in)?|Person)\s*[:\-]\s*([^\n\r]+)"""
        )
        private val SCORE_REGEX = Regex(
            """(?im)(?:SCHUFA[-\s]*)?(?:Basisscore|Bonit[äa]tsscore|Gesamtscore|Scorewert)\s*(?:aktuell|\(Basisscore\))?\s*[:\-]?\s*(\d{1,3}(?:[.,]\d{1,2})?)\s*%?"""
        )
        private val AUSSTELLUNGSDATUM_REGEX = Regex(
            """(?im)\b(?:Ausstellungsdatum|Datum\s+der\s+Auskunft|Erstellt\s+am)\s*[:\-]?\s*(\d{2}\.\d{2}\.\d{4}|\d{4}-\d{2}-\d{2})"""
        )
        private val LABELED_DATE_REGEX = Regex(
            """(?im)\b(?:Datum|Stand)\s*[:\-]?\s*(\d{2}\.\d{2}\.\d{4}|\d{4}-\d{2}-\d{2})"""
        )
        private val FALLBACK_DATE_REGEX = Regex("""\b\d{2}\.\d{2}\.\d{4}\b""")
        private val NEGATIV_LINE_REGEX = Regex(
            """(?im)^[ \t]*(?:Negativmerkmale|Zahlungsst[öo]rungen|Vertragsst[öo]rungen)\s*[:\-]\s*([^\n\r]+)"""
        )
    }
}
