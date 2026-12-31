package de.thkoeln.bpalab.kundendatensystem.versicherung.service

import de.thkoeln.bpalab.kundendatensystem.versicherung.model.VertragDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.VertragsStatus
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.Zahlungsweise
import jakarta.mail.Multipart
import jakarta.mail.Session
import jakarta.mail.internet.MimeMessage
import org.apache.pdfbox.Loader
import org.apache.pdfbox.text.PDFTextStripper
import org.junit.jupiter.api.Assertions.assertDoesNotThrow
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertThrows
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import org.mockito.ArgumentCaptor
import org.mockito.Mockito.doThrow
import org.mockito.Mockito.mock
import org.mockito.Mockito.verify
import org.mockito.Mockito.`when`
import org.springframework.mail.MailSendException
import org.springframework.mail.javamail.JavaMailSender
import java.math.BigDecimal
import java.util.Properties

class MailNotificationServiceTest {

    private fun createMailSenderMock(): Pair<JavaMailSender, ArgumentCaptor<MimeMessage>> {
        val mailSender = mock(JavaMailSender::class.java)
        val session = Session.getInstance(Properties())
        `when`(mailSender.createMimeMessage()).thenAnswer { MimeMessage(session) }
        val captor = ArgumentCaptor.forClass(MimeMessage::class.java)
        return mailSender to captor
    }

    private fun sampleVertrag(status: VertragsStatus = VertragsStatus.AKTIVIERT): VertragDTO =
        VertragDTO().apply {
            id = 10042L
            this.status = status
            zahlungsweise = Zahlungsweise.MONATLICH
            kundennummer = "00000001"
            tarifID = 2L
            tarifName = "Zahnzusatz"
            tarifvariante = "Komfort"
            versicherungssparteName = "Gesundheit"
            grundpraemieMonatlich = BigDecimal("24.90")
            deckungssumme = BigDecimal("5000.00")
            processInstanceKey = 555666777L
            kundeVorname = "Mara"
            kundeNachname = "Lindqvist"
            kundeEmail = "mara.lindqvist@example.de"
            kundeAnschrift = "Rheinauhafen 1, 50678 Köln"
        }

    @Test
    fun `sendVertragAktiviertMail sendet HTML-Mail inklusive 1-Seiten-PDF-Police als Anhang`() {
        val (mailSender, captor) = createMailSenderMock()
        val service = MailNotificationService(mailSender, mailEnabled = true, fromAddress = "Secure4You AG <service@secure4you.de>")

        service.sendVertragAktiviertMail(sampleVertrag(VertragsStatus.AKTIVIERT))

        verify(mailSender).send(captor.capture())
        val mime = captor.value
        assertTrue(mime.subject.contains("#10042"))
        assertEquals("mara.lindqvist@example.de", mime.allRecipients[0].toString())

        val multipart = mime.content as Multipart
        assertTrue(multipart.count >= 2)
        val attachmentPart = (0 until multipart.count)
            .map { multipart.getBodyPart(it) }
            .firstOrNull { it.fileName == "Police_Vertrag_10042.pdf" }
        assertTrue(attachmentPart != null, "PDF-Police muss als Anhang vorhanden sein")

        val pdfBytes = attachmentPart!!.inputStream.readAllBytes()
        val pdfText = Loader.loadPDF(pdfBytes).use { doc ->
            assertEquals(1, doc.numberOfPages)
            PDFTextStripper().getText(doc)
        }
        assertTrue(pdfText.contains("#10042"))
        assertTrue(pdfText.contains("Zahnzusatz, Komfort"))
        assertTrue(pdfText.contains("Mara Lindqvist"))
    }

    @Test
    fun `sendVertragAbgelehntMail enthaelt den exakten Ablehnungsgrund`() {
        val (mailSender, captor) = createMailSenderMock()
        val service = MailNotificationService(mailSender, mailEnabled = true, fromAddress = "Secure4You AG <service@secure4you.de>")

        val reason = "Automatische Ablehnung nach Risikoprüfung: Bonitätsscore (43 %) unterhalb des erforderlichen Mindestwerts."
        service.sendVertragAbgelehntMail(sampleVertrag(VertragsStatus.ABGELEHNT), reason)

        verify(mailSender).send(captor.capture())
        val mime = captor.value
        assertTrue(mime.subject.contains("Ablehnungsbescheid"))
        val html = mime.content.toString()
        assertTrue(html.contains("Bonitätsscore (43 %)"))
    }

    @Test
    fun `Kuendigung, Reaktivierung und Support-Eingang werden sauber versendet`() {
        val (mailSender1, captor1) = createMailSenderMock()
        val service1 = MailNotificationService(mailSender1, true, "Secure4You AG <service@secure4you.de>")
        service1.sendKuendigungBestaetigtMail(sampleVertrag(VertragsStatus.DEAKTIVIERT), "Beitrag zu hoch")
        verify(mailSender1).send(captor1.capture())
        assertTrue(captor1.value.subject.contains("Kündigungsbestätigung"))

        val (mailSender2, captor2) = createMailSenderMock()
        val service2 = MailNotificationService(mailSender2, true, "Secure4You AG <service@secure4you.de>")
        service2.sendVertragReaktiviertMail(sampleVertrag(VertragsStatus.AKTIVIERT))
        verify(mailSender2).send(captor2.capture())
        assertTrue(captor2.value.subject.contains("10 % Treuerabatt"))

        val (mailSender3, captor3) = createMailSenderMock()
        val service3 = MailNotificationService(mailSender3, true, "Secure4You AG <service@secure4you.de>")
        service3.sendSupportEingangMail(
            ticketKey = 888999L,
            kategorie = "Korrekturwunsch zu eingelesenen Daten",
            vertragId = "10042",
            kundenName = "Mara Lindqvist",
            kundenEmail = "mara.lindqvist@example.de",
            nachricht = "Bitte Basisscore prüfen."
        )
        verify(mailSender3).send(captor3.capture())
        assertTrue(captor3.value.subject.contains("Ticket #888999"))
        assertTrue(captor3.value.content.toString().contains("Korrekturwunsch zu eingelesenen Daten"))
    }

    @Test
    fun `nicht erreichbarer SMTP-Server bricht keinen Prozess ab (fail-safe)`() {
        val (mailSender, _) = createMailSenderMock()
        doThrow(MailSendException("Connection refused: localhost:1025"))
            .`when`(mailSender).send(org.mockito.ArgumentMatchers.any(MimeMessage::class.java))

        val service = MailNotificationService(mailSender, true, "Secure4You AG <service@secure4you.de>")
        assertDoesNotThrow {
            service.sendVertragAktiviertMail(sampleVertrag(VertragsStatus.AKTIVIERT))
            service.sendSupportEingangMail(123L, "Technisches Problem", null, "Mara", "mara@example.de", "Test")
        }
    }

    @Test
    fun `Prüf-Eingangs-Mail wird über SMTP versendet und Versandfehler werden weitergegeben`() {
        val (mailSender, captor) = createMailSenderMock()
        val service = MailNotificationService(mailSender, true, "Secure4You AG <service@secure4you.de>")

        service.sendPruefungEingangMail("Mara Lindqvist", "mara@example.de", "10042")

        verify(mailSender).send(captor.capture())
        assertTrue(captor.value.subject.contains("Eingangsbestätigung"))
        assertEquals("mara@example.de", captor.value.allRecipients[0].toString())
        assertTrue(captor.value.content.toString().contains("wird von unserem Fachteam geprüft"))

        val (failingSender, _) = createMailSenderMock()
        doThrow(MailSendException("Connection refused: localhost:1025"))
            .`when`(failingSender).send(org.mockito.ArgumentMatchers.any(MimeMessage::class.java))
        val failingService = MailNotificationService(failingSender, true, "Secure4You AG <service@secure4you.de>")

        assertThrows(MailSendException::class.java) {
            failingService.sendPruefungEingangMail("Mara Lindqvist", "mara@example.de")
        }
        assertThrows(IllegalStateException::class.java) {
            service.sendPruefungEingangMail("Mara Lindqvist", null)
        }
    }
}
