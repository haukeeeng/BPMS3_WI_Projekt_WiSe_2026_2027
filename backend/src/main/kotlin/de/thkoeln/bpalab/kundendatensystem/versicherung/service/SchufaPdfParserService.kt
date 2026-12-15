package de.thkoeln.bpalab.kundendatensystem.versicherung.service

import org.apache.pdfbox.Loader
import org.apache.pdfbox.text.PDFTextStripper
import org.springframework.stereotype.Service
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.time.format.DateTimeParseException
import kotlin.math.roundToInt

data class SchufaExtraktionResult(
    val erkannt: Boolean,
    val dokumentName: String,
    val nachweisToken: String? = null,
    val vorname: String? = null,
    val nachname: String? = null,
    val vollstaendigerName: String? = null,
    val geburtsdatum: String? = null,
    val strasse: String? = null,
    val hausnummer: String? = null,
    val plz: String? = null,
    val ort: String? = null,
    val bonitaetsScoreBasis: Double? = null,
    val bonitaetsScore: Int? = null,
    val ausstellungsdatum: String? = null,
    val negativmerkmaleVorhanden: Boolean = false,
    val negativmerkmale: String = "Keine Angabe erkannt",
    val hinweise: List<String> = emptyList()
)

private data class ExtractedAddress(
    val strasse: String?,
    val hausnummer: String?,
    val plz: String?,
    val ort: String?
)

@Service
class SchufaPdfParserService {

    /**
     * Liest einen hochgeladenen Bonitätsnachweis strikt im Arbeitsspeicher aus (keine Dateisystem-Persistenz).
     */
    fun parse(
        pdfBytes: ByteArray,
        dokumentName: String,
        erwarteterVorname: String? = null,
        erwarteterNachname: String? = null,
        erwartetesGeburtsdatum: String? = null
    ): SchufaExtraktionResult {
        val rawText = Loader.loadPDF(pdfBytes).use { document ->
            PDFTextStripper().getText(document)
        }

        val normalizedText = rawText
            .replace("\u00A0", " ")
            .replace("\r\n", "\n")
            .replace('\r', '\n')

        val (vorname, nachname, vollstaendigerName) = extractName(normalizedText)
        val geburtsdatum = extractGeburtsdatum(normalizedText)
        val adresse = extractAdresse(normalizedText)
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

            val normErwartetesGeb = normalizeIsoDate(erwartetesGeburtsdatum)
            if (normErwartetesGeb != null && geburtsdatum != null && normErwartetesGeb != geburtsdatum) {
                add(
                    "Geburtsdatumsabweichung erkannt: Dokument nennt '${formatDeDate(geburtsdatum)}', im Antrag angegeben ist '${formatDeDate(normErwartetesGeb)}'."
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
            geburtsdatum = geburtsdatum,
            strasse = adresse.strasse,
            hausnummer = adresse.hausnummer,
            plz = adresse.plz,
            ort = adresse.ort,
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

    private fun extractGeburtsdatum(text: String): String? {
        val raw = GEBURTSDATUM_REGEX.find(text)?.groupValues?.get(1)?.trim() ?: return null
        return normalizeIsoDate(raw)
    }

    private fun extractAdresse(text: String): ExtractedAddress {
        var strasse = STRASSE_REGEX.find(text)?.groupValues?.get(1)?.cleanLine()
        var hausnummer = HAUSNUMMER_REGEX.find(text)?.groupValues?.get(1)?.cleanLine()
        var plz = PLZ_REGEX.find(text)?.groupValues?.get(1)?.trim()
        var ort = ORT_REGEX.find(text)?.groupValues?.get(1)?.cleanLine()

        if (!strasse.isNullOrBlank() && hausnummer.isNullOrBlank()) {
            val split = splitStreetAndNumber(strasse)
            strasse = split.first
            hausnummer = split.second
        }

        val combined = ANSCHRIFT_LINE_REGEX.find(text)?.groupValues?.get(1)?.cleanLine()
        if (!combined.isNullOrBlank()) {
            val fullMatch = FULL_ADDRESS_REGEX.find(combined)
            if (fullMatch != null) {
                val streetPart = fullMatch.groupValues[1].cleanLine()
                val extractedPlz = fullMatch.groupValues[2].trim()
                val extractedOrt = fullMatch.groupValues[3].cleanLine()
                val (parsedStreet, parsedNumber) = splitStreetAndNumber(streetPart)

                if (strasse.isNullOrBlank()) strasse = parsedStreet
                if (hausnummer.isNullOrBlank()) hausnummer = parsedNumber
                if (plz.isNullOrBlank()) plz = extractedPlz
                if (ort.isNullOrBlank()) ort = extractedOrt
            } else {
                val plzOrtMatch = PLZ_ORT_REGEX.find(combined)
                if (plzOrtMatch != null) {
                    if (plz.isNullOrBlank()) plz = plzOrtMatch.groupValues[1].trim()
                    if (ort.isNullOrBlank()) ort = plzOrtMatch.groupValues[2].cleanLine()
                }
            }
        }

        return ExtractedAddress(
            strasse = strasse?.ifBlank { null },
            hausnummer = hausnummer?.ifBlank { null },
            plz = plz?.ifBlank { null },
            ort = ort?.ifBlank { null }
        )
    }

    private fun splitStreetAndNumber(streetLine: String): Pair<String, String?> {
        val cleaned = streetLine.cleanLine()
        val match = STREET_SPLIT_REGEX.find(cleaned)
        return if (match != null) {
            val street = match.groupValues[1].cleanLine()
            val number = match.groupValues[2].replace(Regex("\\s+"), "").trim()
            street to number.ifBlank { null }
        } else {
            cleaned to null
        }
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
        private val DE_DATE_FORMATTER = DateTimeFormatter.ofPattern("dd.MM.yyyy")

        fun normalizeIsoDate(raw: String?): String? {
            val cleaned = raw?.trim()?.ifBlank { null } ?: return null
            val parsed = listOf(DateTimeFormatter.ISO_LOCAL_DATE, DE_DATE_FORMATTER).firstNotNullOfOrNull { fmt ->
                try {
                    LocalDate.parse(cleaned, fmt)
                } catch (_: DateTimeParseException) {
                    null
                }
            } ?: return null
            return parsed.format(DateTimeFormatter.ISO_LOCAL_DATE)
        }

        fun formatDeDate(isoOrRaw: String): String {
            val normalized = normalizeIsoDate(isoOrRaw) ?: return isoOrRaw
            return LocalDate.parse(normalized, DateTimeFormatter.ISO_LOCAL_DATE).format(DE_DATE_FORMATTER)
        }

        private val VORNAME_REGEX = Regex(
            """(?im)^[ \t]*Vorname\s*[:\-]\s*([^\n\r]+)"""
        )
        private val NACHNAME_REGEX = Regex(
            """(?im)^[ \t]*Nachname\s*[:\-]\s*([^\n\r]+)"""
        )
        private val COMBINED_NAME_REGEX = Regex(
            """(?im)^[ \t]*(?:Name|Antragsteller(?:in)?|Auskunft\s+f[üu]r|Versicherungsnehmer(?:in)?|Person)\s*[:\-]\s*([^\n\r]+)"""
        )
        private val GEBURTSDATUM_REGEX = Regex(
            """(?im)\b(?:Geburtsdatum|Geboren\s+am|Geb\.\s*am|Geb\.)\s*[:\-]?\s*(\d{2}\.\d{2}\.\d{4}|\d{4}-\d{2}-\d{2})"""
        )
        private val ANSCHRIFT_LINE_REGEX = Regex(
            """(?im)^[ \t]*(?:Anschrift|Adresse|Wohnanschrift|Meldeadresse)\s*[:\-]\s*([^\n\r]+)"""
        )
        private val STRASSE_REGEX = Regex(
            """(?im)^[ \t]*(?:Stra[ßs]e|Strasse)\s*[:\-]\s*([^\n\r]+)"""
        )
        private val HAUSNUMMER_REGEX = Regex(
            """(?im)^[ \t]*(?:Hausnummer|Haus-Nr\.?|Nr\.?)\s*[:\-]\s*([^\n\r]+)"""
        )
        private val PLZ_REGEX = Regex(
            """(?im)^[ \t]*(?:PLZ|Postleitzahl)\s*[:\-]\s*(\d{5})\b"""
        )
        private val ORT_REGEX = Regex(
            """(?im)^[ \t]*(?:Ort|Wohnort|Stadt)\s*[:\-]\s*([^\n\r]+)"""
        )
        private val FULL_ADDRESS_REGEX = Regex(
            """^(.+?)[,\s]+(\d{5})\s+(.+)$"""
        )
        private val PLZ_ORT_REGEX = Regex(
            """\b(\d{5})\s+([^\n\r,]+)$"""
        )
        private val STREET_SPLIT_REGEX = Regex(
            """^(.+?)\s+(\d+\s*[a-zA-Z]?(?:\s*[-/]\s*\d+\s*[a-zA-Z]?)?)$"""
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
