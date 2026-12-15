package de.thkoeln.bpalab.kundendatensystem.versicherung.service

import org.apache.pdfbox.pdmodel.PDDocument
import org.apache.pdfbox.pdmodel.PDPage
import org.apache.pdfbox.pdmodel.PDPageContentStream
import org.apache.pdfbox.pdmodel.common.PDRectangle
import org.apache.pdfbox.pdmodel.font.PDType1Font
import org.apache.pdfbox.pdmodel.font.Standard14Fonts
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import java.nio.file.Files
import java.nio.file.Path

class SchufaPdfParserServiceTest {

    private val parser = SchufaPdfParserService()

    @Test
    fun `generates four neutral demo bonitaet pdfs and parses all accurately`() {
        val repoRoot = Path.of("").toAbsolutePath().let { cwd ->
            if (cwd.fileName?.toString() == "backend") cwd.parent else cwd
        }
        val demoDir = repoRoot.resolve("demo-dokumente")
        Files.createDirectories(demoDir)

        val scenarios = listOf(
            DemoScenario(
                filename = "bonitaet_beispiel_top_96.pdf",
                fullName = "Mara Lindqvist",
                expectedVorname = "Mara",
                expectedNachname = "Lindqvist",
                birthDate = "12.04.1991",
                address = "Rheinauhafen 1, 50678 Köln",
                scoreText = "96,4 %",
                expectedScore = 96,
                expectedBasis = 96.4,
                negativText = "Keine Negativmerkmale",
                expectedNegativ = false,
                hinweisText = "Sehr gute Bonität: Ausschliesslich positive Vertragsinformationen.",
                expectNameMismatch = false
            ),
            DemoScenario(
                filename = "bonitaet_beispiel_mittel_72.pdf",
                fullName = "Mara Lindqvist",
                expectedVorname = "Mara",
                expectedNachname = "Lindqvist",
                birthDate = "12.04.1991",
                address = "Rheinauhafen 1, 50678 Köln",
                scoreText = "72,0 %",
                expectedScore = 72,
                expectedBasis = 72.0,
                negativText = "Keine Negativmerkmale",
                expectedNegativ = false,
                hinweisText = "Mittlere Bonität: Aktuell leicht erhöhte Kreditnutzung vermerkt.",
                expectNameMismatch = false
            ),
            DemoScenario(
                filename = "bonitaet_beispiel_kritisch_42.pdf",
                fullName = "Mara Lindqvist",
                expectedVorname = "Mara",
                expectedNachname = "Lindqvist",
                birthDate = "12.04.1991",
                address = "Rheinauhafen 1, 50678 Köln",
                scoreText = "42,5 %",
                expectedScore = 43,
                expectedBasis = 42.5,
                negativText = "Eintrag vorhanden (1 offene Zahlungsstörung / Mahnverfahren)",
                expectedNegativ = true,
                hinweisText = "Kritische Bonität: Offener Zahlungsrückstand vermerkt.",
                expectNameMismatch = false
            ),
            DemoScenario(
                filename = "bonitaet_beispiel_abweichung_91.pdf",
                fullName = "Erika Musterfrau",
                expectedVorname = "Erika",
                expectedNachname = "Musterfrau",
                birthDate = "24.08.1988",
                address = "Venloer Str. 210, 50823 Köln",
                scoreText = "91,0 %",
                expectedScore = 91,
                expectedBasis = 91.0,
                negativText = "Keine Negativmerkmale",
                expectedNegativ = false,
                hinweisText = "Hinweis: Dokument auf abweichende Person ausgestellt (Korrekturwunsch-Demo).",
                expectNameMismatch = true
            )
        )

        scenarios.forEach { scenario ->
            val target = demoDir.resolve(scenario.filename)
            writeBonitaetDemoPdf(target, scenario)

            val bytes = Files.readAllBytes(target)
            assertTrue(bytes.isNotEmpty(), "${scenario.filename} darf nicht leer sein")

            val result = parser.parse(
                pdfBytes = bytes,
                dokumentName = scenario.filename,
                erwarteterVorname = "Mara",
                erwarteterNachname = "Lindqvist"
            )

            assertTrue(result.erkannt, "${scenario.filename} muss erkannt werden")
            assertEquals(scenario.expectedVorname, result.vorname)
            assertEquals(scenario.expectedNachname, result.nachname)
            assertEquals(scenario.fullName, result.vollstaendigerName)
            assertEquals(scenario.expectedScore, result.bonitaetsScore)
            assertEquals(scenario.expectedBasis, result.bonitaetsScoreBasis)
            assertEquals("01.12.2026", result.ausstellungsdatum)
            assertEquals(scenario.expectedNegativ, result.negativmerkmaleVorhanden)

            val hasMismatchHint = result.hinweise.any { it.contains("Namensabweichung") }
            if (scenario.expectNameMismatch) {
                assertTrue(hasMismatchHint, "${scenario.filename} muss Namensabweichung melden")
            } else {
                assertFalse(hasMismatchHint, "${scenario.filename} darf keine Namensabweichung melden")
            }
        }
    }

    private fun writeBonitaetDemoPdf(target: Path, scenario: DemoScenario) {
        PDDocument().use { doc ->
            val page = PDPage(PDRectangle.A4)
            doc.addPage(page)

            val fontBold = PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD)
            val fontRegular = PDType1Font(Standard14Fonts.FontName.HELVETICA)

            PDPageContentStream(doc, page).use { stream ->
                var y = 770f
                val left = 56f

                fun line(text: String, font: PDType1Font = fontRegular, size: Float = 11f, gap: Float = 18f) {
                    stream.beginText()
                    stream.setFont(font, size)
                    stream.newLineAtOffset(left, y)
                    stream.showText(text)
                    stream.endText()
                    y -= gap
                }

                line("Bonitäts- & Selbstauskunft (Bonitätsnachweis)", fontBold, 16f, 24f)
                line("Deutscher Bonitäts- und Auskunftsdienst - Prüfstelle Köln", fontRegular, 9.5f, 26f)

                line("Angaben zur Person", fontBold, 12f, 20f)
                line("Name: ${scenario.fullName}")
                line("Geburtsdatum: ${scenario.birthDate}")
                line("Anschrift: ${scenario.address}", gap = 26f)

                line("Zusammenfassung der Bonitätsprüfung", fontBold, 12f, 20f)
                line("Ausstellungsdatum: 01.12.2026")
                line("Basisscore: ${scenario.scoreText}", fontBold, 12f, 20f)
                line("Negativmerkmale: ${scenario.negativText}", gap = 24f)

                line("Erläuterung zum Dokument", fontBold, 11f, 18f)
                line(scenario.hinweisText, fontRegular, 10.5f, 22f)
                line("Hinweis: Synthetisches Testdokument für das Secure4You-Kundenportal.", fontRegular, 9f, 14f)
            }

            doc.save(target.toFile())
        }
    }

    private data class DemoScenario(
        val filename: String,
        val fullName: String,
        val expectedVorname: String,
        val expectedNachname: String,
        val birthDate: String,
        val address: String,
        val scoreText: String,
        val expectedScore: Int,
        val expectedBasis: Double,
        val negativText: String,
        val expectedNegativ: Boolean,
        val hinweisText: String,
        val expectNameMismatch: Boolean
    )
}
