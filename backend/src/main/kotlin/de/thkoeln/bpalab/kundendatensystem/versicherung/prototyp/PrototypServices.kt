package de.thkoeln.bpalab.kundendatensystem.versicherung.prototyp

import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Kunde
import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Mitarbeiter
import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Versicherungssparte
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.KundeRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.MitarbeiterRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.VersicherungssparteRepository
import io.camunda.client.CamundaClient
import org.slf4j.LoggerFactory
import org.springframework.boot.ApplicationArguments
import org.springframework.boot.ApplicationRunner
import org.springframework.stereotype.Component
import org.springframework.stereotype.Service
import org.springframework.web.multipart.MultipartFile
import java.io.BufferedReader
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.InputStreamReader
import java.io.OutputStreamWriter
import java.math.BigDecimal
import java.math.RoundingMode
import java.net.InetSocketAddress
import java.net.Socket
import java.nio.charset.StandardCharsets
import java.time.Instant
import java.time.LocalDate
import java.time.Period
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.zip.Inflater

@Component
class PrototypDataSeeder(
    private val sparteRepo: VersicherungssparteRepository,
    private val mitarbeiterRepo: MitarbeiterRepository,
    private val kundeRepo: KundeRepository,
    private val tarifKatalogRepo: PrototypTarifKatalogRepository,
    private val fahrzeugRepo: PrototypFahrzeugRepository,
    private val camundaClient: CamundaClient
) : ApplicationRunner {
    private val logger = LoggerFactory.getLogger(PrototypDataSeeder::class.java)

    override fun run(args: ApplicationArguments) {
        seedStammdaten()
        deployCamundaResources()
    }

    fun seedStammdaten() {
        if (sparteRepo.count() == 0L) {
            val gesundheit = sparteRepo.save(Versicherungssparte().apply {
                name = "Gesundheit"
                genehmigungspflichtig = true
                gesundheitspruefungErforderlich = true
            })
            val sach = sparteRepo.save(Versicherungssparte().apply {
                name = "Sach"
                genehmigungspflichtig = false
                gesundheitspruefungErforderlich = false
            })
            val kfz = sparteRepo.save(Versicherungssparte().apply {
                name = "KFZ"
                genehmigungspflichtig = true
                gesundheitspruefungErforderlich = false
            })

            if (mitarbeiterRepo.count() == 0L) {
                mitarbeiterRepo.save(Mitarbeiter().apply {
                    vorname = "Sabine"
                    nachname = "Keller"
                    email = "sabine.keller@secure4you.de"
                    vertragssparte = gesundheit
                })
                mitarbeiterRepo.save(Mitarbeiter().apply {
                    vorname = "Thomas"
                    nachname = "Berger"
                    email = "thomas.berger@secure4you.de"
                    vertragssparte = sach
                })
                mitarbeiterRepo.save(Mitarbeiter().apply {
                    vorname = "Markus"
                    nachname = "Richter"
                    email = "markus.richter@secure4you.de"
                    vertragssparte = kfz
                })
            }
        } else if (mitarbeiterRepo.count() == 0L) {
            val sparten = sparteRepo.findAll()
            mitarbeiterRepo.save(Mitarbeiter().apply {
                vorname = "Sabine"
                nachname = "Keller"
                email = "sabine.keller@secure4you.de"
                vertragssparte = sparten.firstOrNull()
            })
        }

        if (kundeRepo.count() == 0L) {
            val ma = mitarbeiterRepo.findAll().first()
            kundeRepo.save(Kunde().apply {
                kundennummer = "00000001"
                vorname = "Mara"
                nachname = "Lindqvist"
                geburtsdatum = "1991-04-12"
                email = "mara.lindqvist@example.de"
                strasse = "Rheinauhafen"
                hausnummer = "1"
                plz = "50678"
                ort = "Köln"
                anschrift = "Rheinauhafen 1, 50678 Köln"
                berufsgruppe = "Angestellt"
                iban = "DE89370400440532013000"
                bonitaetsScore = 88
                loeschvermerk = false
                vertriebsmitarbeiter = ma
            })
            kundeRepo.save(Kunde().apply {
                kundennummer = "00000002"
                vorname = "Lukas"
                nachname = "Weber"
                geburtsdatum = "1982-09-23"
                email = "lukas.weber@example.de"
                strasse = "Venloer Straße"
                hausnummer = "240"
                plz = "50823"
                ort = "Köln"
                anschrift = "Venloer Straße 240, 50823 Köln"
                berufsgruppe = "Selbstständig"
                iban = "DE44500105175407324931"
                bonitaetsScore = 76
                loeschvermerk = false
                vertriebsmitarbeiter = ma
            })
        }

        if (tarifKatalogRepo.count() == 0L) {
            val seeds = listOf(
                Triple("zahnzusatz", "Zahnzusatz", "Gesundheit") to listOf(
                    arrayOf("ZAHN_BASIS", "Zahnzusatz Basis", "basis", "180.00", "3000.00", "Solider Grundschutz für Prophylaxe & Zahnerhalt (Basisprämie + individueller DMN-Risikozuschlag).", "Prophylaxe 100 %, Zahnersatz gemäß gewähltem Erstattungssatz"),
                    arrayOf("ZAHN_KOMFORT", "Zahnzusatz Komfort", "komfort", "270.00", "6000.00", "Erweiterter Komfortschutz inkl. Implantaten, Inlays & Wurzelbehandlung.", "Implantate, Inlays, Kunststofffüllungen & Prophylaxe"),
                    arrayOf("ZAHN_PREMIUM", "Zahnzusatz Premium", "premium", "390.00", "12000.00", "Maximalschutz für hochwertigen Zahnersatz, Implantate & Kieferorthopädie.", "Keine Summenbegrenzung ab Jahr 5, Kieferorthopädie inklusive")
                ),
                Triple("pflegezusatz", "Pflegezusatz", "Gesundheit") to listOf(
                    arrayOf("PFLEGE_BASIS", "Pflegezusatz Basis", "basis", "320.00", "18000.00", "Pflegevorsorge zur Absicherung der wichtigsten Pflegekosten im Pflegefall.", "Leistung ab Pflegegrad 2, bundesweite Unterstützung"),
                    arrayOf("PFLEGE_KOMFORT", "Pflegezusatz Komfort", "komfort", "480.00", "30000.00", "Flexibler Pflegeschutz für ambulante & stationäre Versorgung.", "Leistung ab Pflegegrad 1, Pflege-Assistance 24/7"),
                    arrayOf("PFLEGE_PREMIUM", "Pflegezusatz Premium", "premium", "660.00", "48000.00", "Umfassender Premium-Pflegeschutz ohne Wartezeit mit Einmalzahlung.", "Sofortschutz ohne Wartezeit, volle Flexibilität")
                ),
                Triple("HAUSRAT", "Hausratversicherung", "Sach") to listOf(
                    arrayOf("HAUSRAT_DIREKT", "Hausrat Schutz nach Maß", "komfort", "0.00", "85000.00", "Jahresprämie wird direkt per DMN anhand Wohnfläche, Bauart, Lage, Sicherheit & Bausteinen berechnet.", "Feuer, Leitungswasser, Einbruchdiebstahl, optional Fahrrad/Elementar/Glas")
                ),
                Triple("KFZ", "KFZ-Versicherung", "KFZ") to listOf(
                    arrayOf("KFZ_HAFTPFLICHT", "KFZ-Haftpflicht", "KFZ_HAFTPFLICHT", "0.00", "100000000.00", "Gesetzlicher Haftpflichtschutz (Fahrzeug-Basispreis aus DB + DMN-Prämienzuschläge/-rabatte).", "100 Mio. € Pauschaldeckung, Schutzbrief optional"),
                    arrayOf("KFZ_VOLLKASKO", "KFZ-Vollkasko", "KFZ_VOLLKASKO", "0.00", "100000000.00", "Vollkasko inkl. Teilkasko, Eigenschäden & Vandalismus (Fahrzeug-Basispreis + DMN-Zuschlag).", "Neuwertentschädigung 24 Monate, freie Werkstattwahl")
                ),
                Triple("PRIVATHAFTPFLICHT", "Privathaftpflichtversicherung", "Sach") to listOf(
                    arrayOf("PHV_DIREKT", "Privathaftpflicht Direkt", "komfort", "0.00", "50000000.00", "Jahresprämie wird direkt per DMN aus Tarifart (Single / Paar & Familie), Vorversicherung & Risiken berechnet.", "50 Mio. € Deckungssumme, Schlüsselverlust & Forderungsausfall")
                )
            )
            seeds.forEach { (meta, list) ->
                list.forEach { row ->
                    tarifKatalogRepo.save(PrototypTarifKatalog().apply {
                        sparteKey = meta.first
                        sparteLabel = meta.second
                        kategorie = meta.third
                        tarifCode = row[0]
                        tarifName = row[1]
                        tarifvariante = row[2]
                        basisJahrespraemie = BigDecimal(row[3])
                        deckungssumme = BigDecimal(row[4])
                        beschreibung = row[5]
                        highlights = row[6]
                    })
                }
            }
        }

        if (fahrzeugRepo.count() == 0L) {
            val cars = listOf(
                PrototypFahrzeug().apply { fin = "WVWZZZED5PW104921"; hsn = "0603"; tsn = "CKV"; marke = "Volkswagen"; modell = "ID.4 Pro"; antriebsart = "ELEKTRO"; leistungKw = 150; fahrzeugwert = BigDecimal("44900.00"); erstzulassung = "2024-03-15"; basisJahrespreis = BigDecimal("420.00") },
                PrototypFahrzeug().apply { fin = "WBA51FJ090CM88210"; hsn = "0005"; tsn = "CWD"; marke = "BMW"; modell = "320d Touring"; antriebsart = "VERBRENNER"; leistungKw = 140; fahrzeugwert = BigDecimal("49500.00"); erstzulassung = "2023-06-20"; basisJahrespreis = BigDecimal("540.00") },
                PrototypFahrzeug().apply { fin = "VNKKBAC320A219834"; hsn = "5013"; tsn = "AOM"; marke = "Toyota"; modell = "Yaris Hybrid"; antriebsart = "HYBRID"; leistungKw = 85; fahrzeugwert = BigDecimal("24800.00"); erstzulassung = "2024-01-10"; basisJahrespreis = BigDecimal("330.00") },
                PrototypFahrzeug().apply { fin = "WAUZZZF49NA045612"; hsn = "0588"; tsn = "BNO"; marke = "Audi"; modell = "A4 Avant 40 TFSI"; antriebsart = "VERBRENNER"; leistungKw = 150; fahrzeugwert = BigDecimal("46200.00"); erstzulassung = "2022-11-04"; basisJahrespreis = BigDecimal("510.00") },
                PrototypFahrzeug().apply { fin = "LRW3E7FA4PC773190"; hsn = "1480"; tsn = "AAQ"; marke = "Tesla"; modell = "Model 3"; antriebsart = "ELEKTRO"; leistungKw = 208; fahrzeugwert = BigDecimal("42990.00"); erstzulassung = "2024-05-02"; basisJahrespreis = BigDecimal("590.00") },
                PrototypFahrzeug().apply { fin = "VXKUPHNK6N4189023"; hsn = "1889"; tsn = "ABU"; marke = "Opel"; modell = "Corsa 1.2"; antriebsart = "VERBRENNER"; leistungKw = 74; fahrzeugwert = BigDecimal("19400.00"); erstzulassung = "2023-02-18"; basisJahrespreis = BigDecimal("295.00") }
            )
            fahrzeugRepo.saveAll(cars)
        }
    }

    fun deployCamundaResources(): List<String> {
        val deployed = mutableListOf<String>()
        val candidates = listOf(File("../Camunda"), File("Camunda"))
        val camundaRoot = candidates.firstOrNull { it.exists() && it.isDirectory } ?: return deployed

        val filesToDeploy = listOf(
            "DMN/zahnzusatz_zuschlag.dmn",
            "DMN/pflegezusatz_zuschlag.dmn",
            "DMN/hausrat_praemie.dmn",
            "DMN/kfz-praemien-zuschlaege.dmn",
            "DMN/privathaftpflicht_praemie.dmn",
            "DMN/vertragsentscheidung_zahnzusatz.dmn",
            "DMN/vertragsentscheidung_pflegezusatz.dmn",
            "DMN/vertragsentscheidung_hausrat.dmn",
            "DMN/vertragsentscheidung_kfz.dmn",
            "DMN/vertragsentscheidung_privathaftpflicht.dmn",
            "Formulare/01_NeuesForm1.0.form",
            "Formulare/07_Genehmigung_prototyp.form",
            "Formulare/06_Widerruf_prototyp.form",
            "Formulare/08_Support_prototyp.form",
            "BPMN/BPMS_3_final_prototyp_edit.bpmn",
            "BPMN/BPA-C-Rueckgewinnung_prototyp.bpmn",
            "BPMN/BPA-C-Support_prototyp.bpmn"
        )

        filesToDeploy.forEach { rel ->
            val f = File(camundaRoot, rel)
            if (f.exists()) {
                runCatching {
                    camundaClient.newDeployResourceCommand()
                        .addResourceFile(f.absolutePath)
                        .send()
                        .join()
                    deployed.add(rel)
                }.onFailure { err ->
                    logger.warn("Auto-Deploy übersprungen für {}: {}", rel, err.message)
                }
            }
        }
        if (deployed.isNotEmpty()) {
            logger.info("Prototyp-Camunda-Ressourcen erfolgreich deployed ({} Dateien)", deployed.size)
        }
        return deployed
    }
}

data class PrototypSchufaResult(
    val erkannt: Boolean,
    val dokumentName: String,
    val vorname: String?,
    val nachname: String?,
    val geburtsdatum: String?,
    val strasse: String?,
    val hausnummer: String?,
    val plz: String?,
    val ort: String?,
    val bonitaetsScore: Int,
    val ausstellungsdatum: String,
    val negativmerkmaleVorhanden: Boolean,
    val negativmerkmale: String,
    val hinweise: List<String>
)

@Service
class PrototypPdfAndSchufaService {

    fun parseSchufaUpload(file: MultipartFile): PrototypSchufaResult {
        val filename = file.originalFilename?.trim()?.ifBlank { "bonitaetsnachweis.pdf" } ?: "bonitaetsnachweis.pdf"
        val rawBytes = file.bytes
        val extractedText = extractReadablePdfText(rawBytes)

        val scoreMatch = Regex("""(?:Score|Bonit(?:ä|ae)ts(?:score|-Score)|Basisscore)\s*[:=]?\s*(\d{1,3})\s*%?""", RegexOption.IGNORE_CASE)
            .find(extractedText)?.groupValues?.getOrNull(1)?.toIntOrNull()?.coerceIn(10, 100)
            ?: Regex("""\b([3-9]\d)\s*%""").find(extractedText)?.groupValues?.getOrNull(1)?.toIntOrNull()
            ?: when {
                filename.contains("kritisch", ignoreCase = true) || filename.contains("negativ", ignoreCase = true) -> 34
                filename.contains("mittel", ignoreCase = true) || filename.contains("pruefung", ignoreCase = true) -> 52
                else -> 92
            }

        val nameMatch = Regex("""(?:Name|Antragsteller|Person)\s*[:=]\s*([A-ZÄÖÜ][a-zäöüß-]+)\s+([A-ZÄÖÜ][a-zäöüß-]+)""")
            .find(extractedText)
        val vorname = nameMatch?.groupValues?.getOrNull(1)
        val nachname = nameMatch?.groupValues?.getOrNull(2)

        val isoDate = Regex("""\b(19\d{2}|20[0-2]\d)-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])\b""")
            .find(extractedText)?.value
        val deBirthMatch = Regex("""(?:Geburtsdatum|geb\.|Geboren am)\s*[:=]?\s*(0[1-9]|[12]\d|3[01])\.(0[1-9]|1[0-2])\.(19\d{2}|20[0-2]\d)""", RegexOption.IGNORE_CASE)
            .find(extractedText)
        val geburtsdatum = if (deBirthMatch != null) {
            "${deBirthMatch.groupValues[3]}-${deBirthMatch.groupValues[2]}-${deBirthMatch.groupValues[1]}"
        } else isoDate

        val addrMatch = Regex("""([A-ZÄÖÜa-zäöüß.\s-]{3,35})\s+(\d+[a-zA-Z]?)\s*,\s*(\d{5})\s+([A-ZÄÖÜa-zäöüß\s-]{2,25})""")
            .find(extractedText)

        val hasNegative = scoreMatch < 50 ||
            extractedText.contains("Negativmerkmal", ignoreCase = true) && !extractedText.contains("Keine Negativmerkmale", ignoreCase = true)

        val hinweise = mutableListOf<String>()
        if (vorname != null && nachname != null) {
            hinweise.add("Personendaten ($vorname $nachname) aus Dokument erkannt.")
        } else {
            hinweise.add("Score $scoreMatch / 100 aus Bonitätsnachweis übernommen.")
        }
        if (hasNegative) {
            hinweise.add("Hinweis: Kritischer Score / Negativmerkmal erkannt – automatische Risikoprüfung greift.")
        }

        return PrototypSchufaResult(
            erkannt = true,
            dokumentName = filename,
            vorname = vorname,
            nachname = nachname,
            geburtsdatum = geburtsdatum,
            strasse = addrMatch?.groupValues?.getOrNull(1)?.trim(),
            hausnummer = addrMatch?.groupValues?.getOrNull(2)?.trim(),
            plz = addrMatch?.groupValues?.getOrNull(3)?.trim(),
            ort = addrMatch?.groupValues?.getOrNull(4)?.trim(),
            bonitaetsScore = scoreMatch,
            ausstellungsdatum = LocalDate.now().toString(),
            negativmerkmaleVorhanden = hasNegative,
            negativmerkmale = if (hasNegative) "Eintrag / erhöhtes Ausfallrisiko festgestellt" else "Keine Negativmerkmale gespeichert",
            hinweise = hinweise
        )
    }

    private fun extractReadablePdfText(bytes: ByteArray): String {
        val sb = StringBuilder()
        val rawLatin = String(bytes, StandardCharsets.ISO_8859_1)
        sb.append(rawLatin.filter { it.code in 32..126 || it in "äöüÄÖÜß\n\r\t" })

        val streamRegex = Regex("""stream\r?\n([\s\S]*?)\r?\nendstream""")
        streamRegex.findAll(rawLatin).take(15).forEach { m ->
            val chunk = m.groupValues[1].toByteArray(StandardCharsets.ISO_8859_1)
            runCatching {
                val inflater = Inflater()
                inflater.setInput(chunk)
                val out = ByteArrayOutputStream()
                val buf = ByteArray(2048)
                while (!inflater.finished() && out.size() < 65536) {
                    val count = inflater.inflate(buf)
                    if (count <= 0) break
                    out.write(buf, 0, count)
                }
                inflater.end()
                val decompressed = String(out.toByteArray(), StandardCharsets.ISO_8859_1)
                Regex("""\(([^()]{1,200})\)""").findAll(decompressed).forEach { txt ->
                    sb.append(' ').append(txt.groupValues[1])
                }
            }
        }
        return sb.toString()
    }

    fun generatePolicyPdf(d: PrototypVertragDetails): ByteArray {
        val lines = listOf(
            "SECURE4YOU VERSICHERUNG AG - VERSICHERUNGSPOLICE",
            "------------------------------------------------------------------------",
            "Policen- / Vertragsnummer:  S4Y-${d.vertragId ?: d.id ?: 10000}",
            "Camunda Prozessinstanz:     ${d.processInstanceKey ?: "-"}",
            "Vertragsstatus:             ${d.vertragsstatus ?: "AKTIVIERT"}",
            "Ausstellungsdatum:          ${LocalDate.now().format(DateTimeFormatter.ofPattern("dd.MM.yyyy"))}",
            "",
            "VERSICHERUNGSNEHMER",
            "Kundennummer:               ${d.kundennummer ?: "-"} (${if (d.neukunde == true) "Neukunde" else "Bestandskunde"})",
            "Name:                       ${d.vorname ?: ""} ${d.nachname ?: ""}".trim(),
            "Geburtsdatum:               ${d.geburtsdatum ?: "-"}",
            "Anschrift:                  ${listOfNotNull(d.strasse, d.hausnummer).joinToString(" ")}, ${listOfNotNull(d.plz, d.ort).joinToString(" ")}",
            "E-Mail:                     ${d.email ?: "-"}",
            "IBAN:                       ${d.iban ?: "-"}",
            "",
            "TARIF & PRAEMIENBERECHNUNG (CAMUNDA 8 DMN)",
            "Versicherungssparte:        ${d.sparteLabel ?: d.sparte ?: "-"}",
            "Gewählter Tarif:            ${d.tarifName ?: "-"} (${d.tarifvariante ?: "Standard"})",
            "Versicherungsbeginn:        ${d.versicherungsbeginn ?: LocalDate.now().plusDays(1).toString()}",
            "Zahlungsweise:              ${d.zahlungsweise ?: "MONATLICH"}",
            "Selbstbeteiligung:          ${formatEur(d.selbstbeteiligung ?: BigDecimal.ZERO)} EUR",
            "Deckungssumme:              ${formatEur(d.deckungssumme ?: BigDecimal.ZERO)} EUR",
            "Basis-Jahrespraemie:        ${formatEur(d.basisJahrespraemie ?: BigDecimal.ZERO)} EUR / Jahr",
            "DMN-1 Zuschlag / Tarifwert: ${formatEur(d.dmnZuschlagJahrEuro ?: BigDecimal.ZERO)} EUR / Jahr",
            "Gesamt-Jahrespraemie:       ${formatEur(d.berechneteJahrespraemie ?: BigDecimal.ZERO)} EUR / Jahr",
            "Monatlicher Zahlbeitrag:    ${formatEur(d.berechneteMonatspraemie ?: BigDecimal.ZERO)} EUR / Monat",
            "",
            "RISIKO- & BONITAETSPRUEFUNG (DMN 2)",
            "Bonitaetsscore:             ${d.bonitaetsScore ?: "-"} / 100",
            "Pruefnotiz:                 ${d.pruefnotiz ?: "Automatische Dunkelverarbeitung / Freigabe erteilt"}",
            if (!d.ablehnungsgrund.isNullOrBlank()) "Ablehnungsgrund:            ${d.ablehnungsgrund}" else "",
            "------------------------------------------------------------------------",
            "Vielen Dank fuer Ihr Vertrauen in Secure4You. Es gilt das gesetzliche",
            "14-taegige Widerrufsrecht (im BPMS-3-Prototyp als 30s Live-Fenster)."
        ).filter { it.isNotEmpty() }

        return buildSinglePagePdf(lines)
    }

    private fun formatEur(v: BigDecimal): String =
        v.setScale(2, RoundingMode.HALF_UP).toPlainString().replace('.', ',')

    private fun escapePdfText(s: String): String =
        s.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")

    private fun buildSinglePagePdf(lines: List<String>): ByteArray {
        val contentSb = StringBuilder()
        contentSb.append("BT\n/F1 11 Tf\n50 785 Td\n16 TL\n")
        lines.forEachIndexed { idx, line ->
            if (idx == 0) {
                contentSb.append("/F2 14 Tf\n(${escapePdfText(line)}) Tj\nT*\n/F1 10 Tf\n")
            } else {
                contentSb.append("(${escapePdfText(line)}) Tj\nT*\n")
            }
        }
        contentSb.append("ET\n")
        val streamBytes = contentSb.toString().toByteArray(StandardCharsets.ISO_8859_1)

        val objects = listOf(
            "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
            "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
            "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n",
            "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>\nendobj\n",
            "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n",
            "6 0 obj\n<< /Length ${streamBytes.size} >>\nstream\n${String(streamBytes, StandardCharsets.ISO_8859_1)}endstream\nendobj\n"
        )

        val out = ByteArrayOutputStream()
        val header = "%PDF-1.4\n".toByteArray(StandardCharsets.ISO_8859_1)
        out.write(header)
        val offsets = mutableListOf<Int>()
        objects.forEach { obj ->
            offsets.add(out.size())
            out.write(obj.toByteArray(StandardCharsets.ISO_8859_1))
        }
        val xrefOffset = out.size()
        val xref = StringBuilder()
        xref.append("xref\n0 ${objects.size + 1}\n")
        xref.append("0000000000 65535 f \n")
        offsets.forEach { off ->
            xref.append(off.toString().padStart(10, '0')).append(" 00000 n \n")
        }
        xref.append("trailer\n<< /Size ${objects.size + 1} /Root 1 0 R >>\nstartxref\n$xrefOffset\n%%EOF\n")
        out.write(xref.toString().toByteArray(StandardCharsets.ISO_8859_1))
        return out.toByteArray()
    }
}

@Service
class PrototypMailService(
    private val mailLogRepo: PrototypMailLogRepository
) {
    private val logger = LoggerFactory.getLogger(PrototypMailService::class.java)
    private val fmt = DateTimeFormatter.ofPattern("dd.MM.yyyy HH:mm:ss").withZone(ZoneId.systemDefault())

    fun sendMail(
        vertragId: Long?,
        processInstanceKey: Long?,
        empfaengerEmail: String?,
        empfaengerName: String?,
        betreff: String,
        kategorie: String,
        inhaltText: String,
        hatPdfAnhang: Boolean = false
    ): PrototypMailLog {
        val toEmail = empfaengerEmail?.trim()?.ifBlank { "kunde@secure4you.de" } ?: "kunde@secure4you.de"
        val toName = empfaengerName?.trim()?.ifBlank { "Versicherungsnehmer" } ?: "Versicherungsnehmer"
        val sentViaSmtp = trySendMailpitSmtp(toEmail, toName, betreff, inhaltText)

        val log = PrototypMailLog().apply {
            this.vertragId = vertragId
            this.processInstanceKey = processInstanceKey
            this.empfaengerEmail = toEmail
            this.empfaengerName = toName
            this.betreff = betreff
            this.kategorie = kategorie
            this.inhaltText = inhaltText
            this.hatPdfAnhang = hatPdfAnhang
            this.smtpGesendet = sentViaSmtp
            this.erstelltAm = fmt.format(Instant.now())
            this.gelesen = false
        }
        return mailLogRepo.save(log)
    }

    private fun trySendMailpitSmtp(toEmail: String, toName: String, subject: String, body: String): Boolean {
        return runCatching {
            Socket().use { socket ->
                socket.connect(InetSocketAddress("127.0.0.1", 1025), 400)
                socket.soTimeout = 800
                val reader = BufferedReader(InputStreamReader(socket.getInputStream(), StandardCharsets.UTF_8))
                val writer = OutputStreamWriter(socket.getOutputStream(), StandardCharsets.UTF_8)
                fun cmd(line: String) {
                    writer.write("$line\r\n")
                    writer.flush()
                    reader.readLine()
                }
                reader.readLine()
                cmd("EHLO secure4you.local")
                cmd("MAIL FROM:<policen@secure4you.de>")
                cmd("RCPT TO:<$toEmail>")
                cmd("DATA")
                writer.write("From: Secure4You Versicherung <policen@secure4you.de>\r\n")
                writer.write("To: $toName <$toEmail>\r\n")
                writer.write("Subject: $subject\r\n")
                writer.write("Content-Type: text/plain; charset=UTF-8\r\n\r\n")
                writer.write(body.replace("\n", "\r\n"))
                writer.write("\r\n.\r\n")
                writer.flush()
                reader.readLine()
                cmd("QUIT")
                true
            }
        }.getOrElse {
            logger.debug("Mailpit auf Port 1025 nicht aktiv – E-Mail in H2 PrototypMailLog gespeichert.")
            false
        }
    }
}

fun calculateAgeYears(isoBirthDate: String?): Int? {
    if (isoBirthDate.isNullOrBlank()) return null
    return runCatching {
        Period.between(LocalDate.parse(isoBirthDate.trim()), LocalDate.now()).years
    }.getOrNull()
}
