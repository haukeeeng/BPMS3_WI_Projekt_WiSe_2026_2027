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
    fun `generates demo schufa pdfs and parses all three score tiers accurately`() {
        val repoRoot = Path.of("").toAbsolutePath().let { cwd ->
            if (cwd.fileName?.toString() == "backend") cwd.parent else cwd
        }
        val demoDir = repoRoot.resolve("demo-dokumente")
        Files.createDirectories(demoDir)

        val scenarios = listOf(
            DemoScenario(
                filename = "schufa_beispiel_top_96.pdf",
                scoreText = "96,4 %",
                expectedScore = 96,
                expectedBasis = 96.4,
                negativText = "Keine Negativmerkmale",
                expectedNegativ = false,
                hinweisText = "Sehr gute Bonitaet: Ausschliesslich positive Vertragsinformationen."
            ),
            DemoScenario(
                filename = "schufa_beispiel_mittel_72.pdf",
                scoreText = "72,0 %",
                expectedScore = 72,
                expectedBasis = 72.0,
                negativText = "Keine Negativmerkmale",
                expectedNegativ = false,
                hinweisText = "Mittlere Bonitaet: Aktuell leicht erhoehte Kreditnutzung vermerkt."
            ),
            DemoScenario(
                filename = "schufa_beispiel_kritisch_42.pdf",
                scoreText = "42,0 %",
                expectedScore = 42,
                expectedBasis = 42.0,
                negativText = "Eintrag vorhanden (1 offene Zahlungsstörung / Mahnverfahren)",
                expectedNegativ = true,
                hinweisText = "Kritische Bonitaet: Offener Zahlungsrueckstand vermerkt."
            )
        )

        scenarios.forEach { scenario ->
            val target = demoDir.resolve(scenario.filename)
            writeSchufaDemoPdf(target, scenario)

            val bytes = Files.readAllBytes(target)
            assertTrue(bytes.isNotEmpty(), "${scenario.filename} darf nicht leer sein")

            val result = parser.parse(
                pdfBytes = bytes,
                dokumentName = scenario.filename,
                erwarteterVorname = "Mara",
                erwarteterNachname = "Lindqvist"
            )

            assertTrue(result.erkannt, "${scenario.filename} muss erkannt werden")
            assertEquals("Mara", result.vorname)
            assertEquals("Lindqvist", result.nachname)
            assertEquals("Mara Lindqvist", result.vollstaendigerName)
            assertEquals(scenario.expectedScore, result.bonitaetsScore)
            assertEquals(scenario.expectedBasis, result.bonitaetsScoreBasis)
            assertEquals("01.12.2026", result.ausstellungsdatum)
            assertEquals(scenario.expectedNegativ, result.negativmerkmaleVorhanden)
            assertFalse(result.hinweise.any { it.contains("Namensabweichung") })
        }
    }

    private fun writeSchufaDemoPdf(target: Path, scenario: DemoScenario) {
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

                line("SCHUFA-BonitätsAuskunft (Demo-Nachweis)", fontBold, 16f, 24f)
                line("SCHUFA Holding AG - Kormoranweg 5 - 65201 Wiesbaden", fontRegular, 9.5f, 26f)

                line("Angaben zur Person", fontBold, 12f, 20f)
                line("Name: Mara Lindqvist")
                line("Geburtsdatum: 12.04.1991")
                line("Anschrift: Rheinauhafen 1, 50678 Köln", gap = 26f)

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
        val scoreText: String,
        val expectedScore: Int,
        val expectedBasis: Double,
        val negativText: String,
        val expectedNegativ: Boolean,
        val hinweisText: String
    )
}
