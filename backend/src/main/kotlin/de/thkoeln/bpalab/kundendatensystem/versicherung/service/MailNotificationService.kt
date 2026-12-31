package de.thkoeln.bpalab.kundendatensystem.versicherung.service

import de.thkoeln.bpalab.kundendatensystem.versicherung.model.VertragDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.Zahlungsweise
import org.apache.pdfbox.pdmodel.PDDocument
import org.apache.pdfbox.pdmodel.PDPage
import org.apache.pdfbox.pdmodel.PDPageContentStream
import org.apache.pdfbox.pdmodel.common.PDRectangle
import org.apache.pdfbox.pdmodel.font.PDType1Font
import org.apache.pdfbox.pdmodel.font.Standard14Fonts
import org.slf4j.LoggerFactory
import org.springframework.beans.factory.annotation.Value
import org.springframework.core.io.ByteArrayResource
import org.springframework.mail.javamail.JavaMailSender
import org.springframework.mail.javamail.MimeMessageHelper
import org.springframework.stereotype.Service
import java.io.ByteArrayOutputStream
import java.math.BigDecimal
import java.nio.charset.StandardCharsets
import java.text.NumberFormat
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.util.Locale

@Service
class MailNotificationService(
    private val mailSender: JavaMailSender,
    @Value("\${secure4you.mail.enabled:true}")
    private val mailEnabled: Boolean,
    @Value("\${secure4you.mail.from:Secure4You AG <service@secure4you.de>}")
    private val fromAddress: String
) {
    private val logger = LoggerFactory.getLogger(MailNotificationService::class.java)

    fun sendVertragAktiviertMail(vertrag: VertragDTO, fallbackEmail: String? = null) {
        val recipient = resolveRecipientEmail(vertrag.kundeEmail, fallbackEmail) ?: return
        val vertragId = vertrag.id ?: 0L
        val tarifTitle = formatTarifTitle(vertrag.tarifName, vertrag.tarifvariante)
        val kundenName = formatKundenName(vertrag)

        val bodyHtml = buildString {
            append("<p>Guten Tag ${esc(kundenName)},</p>")
            append("<p>herzlich willkommen bei der Secure4You AG! Ihr Versicherungsantrag wurde geprüft und Ihr Vertrag ist ab sofort <strong>aktiviert</strong>.</p>")
            append(
                renderKeyValueTable(
                    buildList {
                        add("Vertragsnummer" to "#$vertragId")
                        add("Versicherungsnehmer" to kundenName)
                        add("Versicherungssparte" to (vertrag.versicherungssparteName ?: "Versicherung"))
                        add("Tarif & Leistungsstufe" to tarifTitle)
                        vertrag.basisJahrespraemie?.let {
                            add("Basis-Jahresbeitrag" to formatYearlyPremium(it))
                        }
                        vertrag.dmnZuschlagJahrEuro?.let {
                            add("Risikozuschlag / Tarifwert (DMN)" to formatYearlyPremium(it))
                        }
                        vertrag.berechneteJahrespraemie?.let {
                            val suffix = if (vertrag.treuerabattAngewendet) " (inkl. 10 % Treuerabatt)" else ""
                            add("Berechneter Jahresbeitrag" to "${formatYearlyPremium(it)}$suffix")
                        }
                        add("Monatlicher Beitrag" to formatMonthlyPremium(vertrag.monatsbeitrag ?: vertrag.grundpraemieMonatlich))
                        add("Deckungssumme" to formatCoverage(vertrag.deckungssumme))
                        add("Zahlungsweise" to formatZahlungsweise(vertrag.zahlungsweise))
                    }
                )
            )
            append("<p>Im Anhang dieser E-Mail erhalten Sie Ihren persönlichen Versicherungsschein (<strong>Police_Vertrag_$vertragId.pdf</strong>).</p>")
            append("<p style=\"color:#475569;font-size:13px;\">Widerrufsrecht: Sie können Ihre Vertragserklärung innerhalb von 14 Tagen ohne Angabe von Gründen in Textform widerrufen.</p>")
        }

        val html = wrapHtmlEmail(
            eyebrow = "Vertragsaktivierung & Versicherungsschein",
            headline = "Ihr Versicherungsschutz ist aktiv",
            contentHtml = bodyHtml
        )

        val pdfBytes = runCatching { generatePolicePdf(vertrag) }.getOrNull()
        sendHtmlMailSafely(
            recipient = recipient,
            subject = "Ihr Versicherungsschein zu Vertrag #$vertragId – Willkommen bei der Secure4You AG",
            html = html,
            attachmentName = pdfBytes?.let { "Police_Vertrag_$vertragId.pdf" },
            attachmentBytes = pdfBytes
        )
    }

    fun sendVertragAbgelehntMail(
        vertrag: VertragDTO,
        ablehnungsgrund: String,
        fallbackEmail: String? = null
    ) {
        val recipient = resolveRecipientEmail(vertrag.kundeEmail, fallbackEmail) ?: return
        val vertragId = vertrag.id ?: 0L
        val tarifTitle = formatTarifTitle(vertrag.tarifName, vertrag.tarifvariante)
        val kundenName = formatKundenName(vertrag)
        val cleanReason = ablehnungsgrund.trim().ifBlank { "Ablehnung nach Prüfung der Annahmerichtlinien." }

        val bodyHtml = buildString {
            append("<p>Guten Tag ${esc(kundenName)},</p>")
            append("<p>vielen Dank für Ihren Antrag auf den Tarif <strong>${esc(tarifTitle)}</strong> (Vorgang #$vertragId).</p>")
            append("<p>Nach sorgfältiger Prüfung gemäß unseren Annahmerichtlinien müssen wir Ihnen leider mitteilen, dass wir Ihren Antrag nicht annehmen können.</p>")
            append(
                "<div style=\"margin:16px 0;padding:14px 16px;border-left:4px solid #b91c1c;background:#fef2f2;border-radius:6px;\">" +
                    "<div style=\"font-size:12px;font-weight:700;text-transform:uppercase;color:#991b1b;margin-bottom:4px;\">Begründung</div>" +
                    "<div style=\"color:#1e293b;\">${esc(cleanReason)}</div>" +
                    "</div>"
            )
            append("<p>Aus diesem Antrag entstehen Ihnen selbstverständlich keinerlei Kosten oder Verpflichtungen. Den vollständigen Ablehnungsbescheid finden Sie zusätzlich jederzeit in Ihrem Digitalen Postfach.</p>")
        }

        val html = wrapHtmlEmail(
            eyebrow = "Prüfbescheid",
            headline = "Ablehnungsbescheid zu Ihrem Antrag #$vertragId",
            contentHtml = bodyHtml
        )

        sendHtmlMailSafely(
            recipient = recipient,
            subject = "Ablehnungsbescheid zu Ihrem Antrag #$vertragId – Secure4You AG",
            html = html
        )
    }

    fun sendKuendigungBestaetigtMail(
        vertrag: VertragDTO,
        kuendigungsgrund: String? = null,
        fallbackEmail: String? = null
    ) {
        val recipient = resolveRecipientEmail(vertrag.kundeEmail, fallbackEmail) ?: return
        val vertragId = vertrag.id ?: 0L
        val tarifTitle = formatTarifTitle(vertrag.tarifName, vertrag.tarifvariante)
        val kundenName = formatKundenName(vertrag)

        val rows = buildList {
            add("Vertragsnummer" to "#$vertragId")
            add("Tarif & Leistungsstufe" to tarifTitle)
            add("Neuer Vertragsstatus" to "DEAKTIVIERT")
            kuendigungsgrund?.trim()?.ifBlank { null }?.let { add("Angegebenes Anliegen" to it) }
        }

        val bodyHtml = buildString {
            append("<p>Guten Tag ${esc(kundenName)},</p>")
            append("<p>hiermit bestätigen wir die Beendigung Ihres Versicherungsvertrags bei der Secure4You AG.</p>")
            append(renderKeyValueTable(rows))
            append("<p>Es erfolgen keine weiteren Beitragsabbuchungen zu diesem Vertrag. Ihre Kündigungsbestätigung steht zusätzlich in Ihrem Digitalen Postfach zum Abruf bereit.</p>")
        }

        val html = wrapHtmlEmail(
            eyebrow = "Vertragsbeendigung",
            headline = "Kündigungsbestätigung zu Vertrag #$vertragId",
            contentHtml = bodyHtml
        )

        sendHtmlMailSafely(
            recipient = recipient,
            subject = "Kündigungsbestätigung zu Vertrag #$vertragId – Secure4You AG",
            html = html
        )
    }

    fun sendVertragReaktiviertMail(vertrag: VertragDTO, fallbackEmail: String? = null) {
        val recipient = resolveRecipientEmail(vertrag.kundeEmail, fallbackEmail) ?: return
        val vertragId = vertrag.id ?: 0L
        val tarifTitle = formatTarifTitle(vertrag.tarifName, vertrag.tarifvariante)
        val kundenName = formatKundenName(vertrag)

        val bodyHtml = buildString {
            append("<p>Guten Tag ${esc(kundenName)},</p>")
            append("<p>vielen Dank für Ihr Vertrauen! Wir bestätigen die Fortführung Ihres Vertrags mit unserem persönlichen Treueangebot (<strong>10 % Treuerabatt für 12 Monate</strong>).</p>")
            append(
                renderKeyValueTable(
                    listOf(
                        "Vertragsnummer" to "#$vertragId",
                        "Tarif & Leistungsstufe" to tarifTitle,
                        "Vertragsstatus" to "AKTIVIERT",
                        "Treuevorteil" to "10 % Rabatt für die nächsten 12 Monate"
                    )
                )
            )
            append("<p>Ihr Versicherungsschutz besteht ohne Unterbrechung weiter.</p>")
        }

        val html = wrapHtmlEmail(
            eyebrow = "Vertragsfortführung",
            headline = "Ihr Vertrag #$vertragId bleibt aktiv",
            contentHtml = bodyHtml
        )

        sendHtmlMailSafely(
            recipient = recipient,
            subject = "Bestätigung Ihrer Vertragsfortführung mit 10 % Treuerabatt (Vertrag #$vertragId)",
            html = html
        )
    }

    fun sendPruefungEingangMail(
        kundenName: String,
        kundenEmail: String?,
        vertragId: String? = null
    ) {
        val recipient = kundenEmail?.trim()?.ifBlank { null }
            ?: throw IllegalStateException("Keine Kunden-E-Mail für die Eingangsbestätigung vorhanden.")
        val reference = vertragId?.trim()?.ifBlank { null }
        val referenceText = reference?.let { " (Vorgang #${esc(it)})" }.orEmpty()
        val content = buildString {
            append("<p>Guten Tag ${esc(kundenName)},</p>")
            append("<p>wir haben Ihren Versicherungsantrag$referenceText erhalten. Er wird von unserem Fachteam geprüft.</p>")
            append("<p>Sie erhalten eine weitere Nachricht, sobald die Prüfung abgeschlossen ist.</p>")
        }
        val html = wrapHtmlEmail(
            eyebrow = "Antragseingang & manuelle Prüfung",
            headline = "Ihr Antrag ist eingegangen",
            contentHtml = content
        )
        sendHtmlMailSafely(
            recipient = recipient,
            subject = "Eingangsbestätigung Ihres Versicherungsantrags – Secure4You AG",
            html = html,
            throwOnFailure = true
        )
    }

    fun sendSupportEingangMail(
        ticketKey: Long,
        kategorie: String,
        vertragId: String?,
        kundenName: String,
        kundenEmail: String,
        nachricht: String
    ) {
        val recipient = kundenEmail.trim().ifBlank { null } ?: return
        val rows = buildList {
            add("Ticketnummer" to "#$ticketKey")
            add("Kategorie" to kategorie)
            vertragId?.trim()?.ifBlank { null }?.let { add("Betroffener Vertrag" to "#$it") }
            add("Status" to "EINGEGANGEN")
        }
        val preview = nachricht.trim().let { if (it.length > 350) it.take(347) + "..." else it }

        val bodyHtml = buildString {
            append("<p>Guten Tag ${esc(kundenName.ifBlank { "Kundin / Kunde" })},</p>")
            append("<p>vielen Dank für Ihre Nachricht. Ihre Support-Anfrage ist bei unserem Service-Team eingegangen und wird schnellstmöglich bearbeitet.</p>")
            append(renderKeyValueTable(rows))
            append(
                "<div style=\"margin:16px 0;padding:12px 14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;\">" +
                    "<div style=\"font-size:12px;font-weight:700;color:#475569;margin-bottom:4px;\">Ihre übermittelte Nachricht</div>" +
                    "<div style=\"color:#1e293b;white-space:pre-wrap;\">${esc(preview)}</div>" +
                    "</div>"
            )
        }

        val html = wrapHtmlEmail(
            eyebrow = "Kundenservice & Support",
            headline = "Eingangsbestätigung (Ticket #$ticketKey)",
            contentHtml = bodyHtml
        )

        sendHtmlMailSafely(
            recipient = recipient,
            subject = "Eingangsbestätigung Ihrer Support-Anfrage (Ticket #$ticketKey)",
            html = html
        )
    }

    fun generatePolicePdf(vertrag: VertragDTO): ByteArray {
        val vertragId = vertrag.id ?: 0L
        val today = LocalDate.now().format(DE_DATE_FORMATTER)
        val kundenName = formatKundenName(vertrag)
        val tarifTitle = formatTarifTitle(vertrag.tarifName, vertrag.tarifvariante)
        val sparteLabel = vertrag.versicherungssparteName?.takeIf { it.isNotBlank() } ?: "Versicherung"

        return ByteArrayOutputStream().use { output ->
            PDDocument().use { doc ->
                val page = PDPage(PDRectangle.A4)
                doc.addPage(page)

                val fontBold = PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD)
                val fontRegular = PDType1Font(Standard14Fonts.FontName.HELVETICA)

                PDPageContentStream(doc, page).use { stream ->
                    var y = 780f
                    val left = 54f
                    val maxWidth = 486f

                    fun writeLine(text: String, font: PDType1Font = fontRegular, size: Float = 10.5f, gap: Float = 16f) {
                        val wrappedLines = wrapPdfText(sanitizePdfText(text), font, size, maxWidth)
                        for (line in wrappedLines) {
                            if (y < 60f) break
                            stream.beginText()
                            stream.setFont(font, size)
                            stream.newLineAtOffset(left, y)
                            stream.showText(line)
                            stream.endText()
                            y -= gap
                        }
                    }

                    writeLine("Secure4You AG – Versicherungsschein (Police)", fontBold, 16f, 22f)
                    writeLine("Digitales Versicherungs- & Self-Service-Portal · Alle Sparten", fontRegular, 9.5f, 26f)

                    writeLine("Vertragsdaten", fontBold, 12f, 18f)
                    writeLine("Vertragsnummer: #$vertragId")
                    writeLine("Ausstellungsdatum: $today")
                    writeLine("Status: ${vertrag.status?.name ?: "AKTIVIERT"}")
                    vertrag.processInstanceKey?.let { writeLine("Vorgangsreferenz (Camunda): #$it") }
                    y -= 10f

                    writeLine("Versicherungsnehmer", fontBold, 12f, 18f)
                    writeLine("Name: $kundenName")
                    vertrag.kundennummer?.takeIf { it.isNotBlank() }?.let { writeLine("Kundennummer: $it") }
                    vertrag.kundeAnschrift?.takeIf { it.isNotBlank() }?.let { writeLine("Anschrift: $it") }
                    vertrag.kundeEmail?.takeIf { it.isNotBlank() }?.let { writeLine("E-Mail: $it") }
                    y -= 10f

                    writeLine("Tarif & Beitragsberechnung", fontBold, 12f, 18f)
                    writeLine("Versicherungssparte: $sparteLabel")
                    writeLine("Tarif & Leistungsstufe: $tarifTitle")
                    vertrag.basisJahrespraemie?.let {
                        writeLine("Basis-Jahresbeitrag: ${formatYearlyPremium(it)}")
                    }
                    vertrag.dmnZuschlagJahrEuro?.let {
                        writeLine("DMN-Risikozuschlag / Tarifwert: ${formatYearlyPremium(it)}")
                    }
                    vertrag.berechneteJahrespraemie?.let {
                        val rabattHinweis = if (vertrag.treuerabattAngewendet) " (inkl. 10 % Treuerabatt)" else ""
                        writeLine("Berechneter Jahresbeitrag: ${formatYearlyPremium(it)}$rabattHinweis")
                    }
                    writeLine("Monatlicher Beitrag: ${formatMonthlyPremium(vertrag.monatsbeitrag ?: vertrag.grundpraemieMonatlich)}")
                    writeLine("Deckungssumme: ${formatCoverage(vertrag.deckungssumme)}")
                    writeLine("Zahlungsweise: ${formatZahlungsweise(vertrag.zahlungsweise)}")
                    writeLine("Vertragslaufzeit: Unbefristet (12 Monate Mindestlaufzeit, danach monatlich kündbar)", gap = 22f)

                    if (!vertrag.pruefnotiz.isNullOrBlank()) {
                        writeLine("Prüf- / Vertragsvermerk", fontBold, 11.5f, 17f)
                        writeLine(vertrag.pruefnotiz!!, fontRegular, 10f, 15f)
                        y -= 8f
                    }
                    if (!vertrag.ablehnungsgrund.isNullOrBlank()) {
                        writeLine("Begründung der Ablehnung", fontBold, 11.5f, 17f)
                        writeLine(vertrag.ablehnungsgrund!!, fontRegular, 10f, 15f)
                        y -= 8f
                    }

                    writeLine("Wichtige Hinweise", fontBold, 11.5f, 17f)
                    writeLine(
                        "Widerrufsrecht: Sie können Ihre Vertragserklärung innerhalb von 14 Tagen ohne Angabe von Gründen in Textform widerrufen.",
                        fontRegular,
                        9.5f,
                        14f
                    )
                    y -= 6f
                    writeLine("Dieses Dokument wurde elektronisch erstellt und ist ohne Unterschrift gültig.", fontRegular, 9f, 13f)
                }

                doc.save(output)
            }
            output.toByteArray()
        }
    }

    private fun sendHtmlMailSafely(
        recipient: String,
        subject: String,
        html: String,
        attachmentName: String? = null,
        attachmentBytes: ByteArray? = null,
        throwOnFailure: Boolean = false
    ) {
        if (!mailEnabled) {
            if (throwOnFailure) {
                throw IllegalStateException("Mailversand ist deaktiviert; '$subject' wurde nicht versendet.")
            }
            logger.debug("Mailversand deaktiviert (secure4you.mail.enabled=false), überspringe '{}'.", subject)
            return
        }

        try {
            val message = mailSender.createMimeMessage()
            val multipart = attachmentName != null && attachmentBytes != null
            val helper = MimeMessageHelper(message, multipart, StandardCharsets.UTF_8.name())
            helper.setFrom(fromAddress)
            helper.setTo(recipient)
            helper.setSubject(subject)
            helper.setText(html, true)

            if (attachmentName != null && attachmentBytes != null) {
                helper.addAttachment(attachmentName, ByteArrayResource(attachmentBytes), "application/pdf")
            }

            mailSender.send(message)
            logger.info("E-Mail '{}' erfolgreich an {} gesendet (Anhang={}).", subject, recipient, attachmentName ?: "keiner")
        } catch (ex: Exception) {
            if (throwOnFailure) {
                throw ex
            }
            logger.warn(
                "E-Mail '{}' an {} konnte nicht über SMTP gesendet werden (Prozess läuft weiter): {}",
                subject,
                recipient,
                ex.message ?: ex.javaClass.simpleName
            )
        }
    }

    private fun wrapHtmlEmail(eyebrow: String, headline: String, contentHtml: String): String =
        """
        <!DOCTYPE html>
        <html lang="de">
        <body style="margin:0;padding:24px;background:#f4f4f1;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#111827;line-height:1.55;">
          <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;">
            <div style="height:4px;background:#106248;"></div>
            <div style="padding:28px 28px 20px 28px;">
              <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#106248;">${esc(eyebrow)}</div>
              <h1 style="margin:8px 0 18px 0;font-size:21px;font-weight:600;color:#0f172a;">${esc(headline)}</h1>
              <div style="font-size:14px;color:#1e293b;">
                $contentHtml
              </div>
            </div>
            <div style="padding:14px 28px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">
              Secure4You AG · Kundenservice · Rheinauhafen 1, 50678 Köln
            </div>
          </div>
        </body>
        </html>
        """.trimIndent()

    private fun renderKeyValueTable(rows: List<Pair<String, String>>): String = buildString {
        append("<table style=\"width:100%;border-collapse:collapse;margin:16px 0;font-size:13px;border:1px solid #e2e8f0;\">")
        rows.forEach { (label, value) ->
            append("<tr>")
            append("<td style=\"padding:9px 12px;border-bottom:1px solid #e2e8f0;background:#f8fafc;color:#475569;width:44%;\">${esc(label)}</td>")
            append("<td style=\"padding:9px 12px;border-bottom:1px solid #e2e8f0;font-weight:600;color:#0f172a;\">${esc(value)}</td>")
            append("</tr>")
        }
        append("</table>")
    }

    private fun resolveRecipientEmail(primary: String?, fallback: String?): String? =
        primary?.trim()?.ifBlank { null } ?: fallback?.trim()?.ifBlank { null }

    private fun formatKundenName(vertrag: VertragDTO): String {
        val full = listOfNotNull(
            vertrag.kundeVorname?.trim()?.ifBlank { null },
            vertrag.kundeNachname?.trim()?.ifBlank { null }
        ).joinToString(" ")
        return full.ifBlank { "Kundin / Kunde" }
    }

    private fun formatTarifTitle(tarifName: String?, tarifvariante: String?): String =
        listOfNotNull(
            tarifName?.trim()?.ifBlank { null },
            tarifvariante?.trim()?.ifBlank { null }
        ).joinToString(", ").ifBlank { "Gesundheitstarif" }

    private fun formatMonthlyPremium(value: BigDecimal?): String =
        if (value == null) "Gemäß Tarif" else "${DE_NUMBER_FORMATTER.format(value)} € / Monat"

    private fun formatYearlyPremium(value: BigDecimal?): String =
        if (value == null) "Gemäß Tarif" else "${DE_NUMBER_FORMATTER.format(value)} € / Jahr"

    private fun formatCoverage(value: BigDecimal?): String =
        if (value == null) "Tarifgemäß" else "${DE_INT_FORMATTER.format(value)} €"

    private fun formatZahlungsweise(zahlungsweise: Zahlungsweise?): String = when (zahlungsweise) {
        Zahlungsweise.MONATLICH -> "Monatlich"
        Zahlungsweise.VIERTELJAEHRLICH -> "Vierteljährlich"
        Zahlungsweise.HALBJAEHRLICH -> "Halbjährlich"
        Zahlungsweise.JAEHRLICH -> "Jährlich"
        null -> "Monatlich"
    }

    private fun esc(value: String): String = buildString(value.length) {
        for (ch in value) {
            when (ch) {
                '&' -> append("&amp;")
                '<' -> append("&lt;")
                '>' -> append("&gt;")
                '"' -> append("&quot;")
                '\'' -> append("&#39;")
                else -> append(ch)
            }
        }
    }

    private fun sanitizePdfText(input: String): String = buildString(input.length) {
        val encoder = WIN_ANSI_CHARSET.newEncoder()
        for (ch in input) {
            val normalized = when (ch) {
                '\r', '\n', '\t' -> ' '
                else -> ch
            }
            if (encoder.canEncode(normalized)) {
                append(normalized)
            } else {
                append(' ')
            }
        }
    }

    private fun wrapPdfText(text: String, font: PDType1Font, size: Float, maxWidth: Float): List<String> {
        val words = text.split(Regex("\\s+")).filter { it.isNotEmpty() }
        if (words.isEmpty()) return listOf("")
        val result = mutableListOf<String>()
        var current = StringBuilder()
        for (word in words) {
            val candidate = if (current.isEmpty()) word else "$current $word"
            val width = font.getStringWidth(candidate) / 1000f * size
            if (width <= maxWidth || current.isEmpty()) {
                current = StringBuilder(candidate)
            } else {
                result.add(current.toString())
                current = StringBuilder(word)
            }
        }
        if (current.isNotEmpty()) {
            result.add(current.toString())
        }
        return result
    }

    companion object {
        private val WIN_ANSI_CHARSET = java.nio.charset.Charset.forName("windows-1252")
        private val DE_DATE_FORMATTER: DateTimeFormatter = DateTimeFormatter.ofPattern("dd.MM.yyyy")
        private val DE_NUMBER_FORMATTER: NumberFormat = NumberFormat.getNumberInstance(Locale.GERMANY).apply {
            minimumFractionDigits = 2
            maximumFractionDigits = 2
        }
        private val DE_INT_FORMATTER: NumberFormat = NumberFormat.getIntegerInstance(Locale.GERMANY)
    }
}
