package de.thkoeln.bpalab.kundendatensystem.versicherung.api

import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Versicherungssparte
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.GesundheitsdatenDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.TarifRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.VersicherungssparteRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.VertragRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.GesundheitsdatenService
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.MailNotificationService
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.SchufaExtraktionResult
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.SchufaPdfParserService
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.VertragService
import io.camunda.client.CamundaClient
import io.camunda.client.api.CamundaFuture
import io.camunda.client.api.command.CreateProcessInstanceCommandStep1
import io.camunda.client.api.response.ProcessInstanceEvent
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import org.mockito.ArgumentCaptor
import org.mockito.ArgumentMatchers.any
import org.mockito.Mockito.mock
import org.mockito.Mockito.`when`
import org.springframework.http.HttpStatus
import org.springframework.mock.web.MockMultipartFile
import org.apache.pdfbox.pdmodel.PDDocument
import org.apache.pdfbox.pdmodel.PDPage
import java.io.ByteArrayOutputStream
import java.math.BigDecimal

class AntragRestControllerTest {

    @Test
    fun `missing score and invalid birth date require manual review while valid dates normalize to ISO`() {
        val sparteEntity = Versicherungssparte().apply {
            id = 1L
            name = "Gesundheit"
        }
        val sparteRepository = mock(VersicherungssparteRepository::class.java)
        `when`(sparteRepository.findAll()).thenReturn(listOf(sparteEntity))

        val tarifRepository = mock(TarifRepository::class.java)
        `when`(tarifRepository.findByVersicherungssparteId(1L)).thenReturn(emptyList())
        `when`(tarifRepository.findAll()).thenReturn(emptyList())

        val (camundaClient, variablesCaptor) = mockCamunda()
        val gesundheitsdatenService = mock(GesundheitsdatenService::class.java)
        `when`(gesundheitsdatenService.create(anyObject(GesundheitsdatenDTO()))).thenReturn(100L)

        val controller = AntragRestController(
            camundaClient = camundaClient,
            versicherungssparteRepository = sparteRepository,
            tarifRepository = tarifRepository,
            vertragRepository = mock(VertragRepository::class.java),
            vertragService = mock(VertragService::class.java),
            schufaPdfParserService = SchufaPdfParserService(),
            gesundheitsdatenService = gesundheitsdatenService,
            mailNotificationService = mock(MailNotificationService::class.java),
            onboardingProcessId = "BPA-C-Online-Gesundheit",
            rueckgewinnungProcessId = "BPA-C-Rueckgewinnung",
            camundaRestAddress = "http://localhost:8080"
        )

        val missingTokenResponse = controller.starteAntrag(
            AntragRequest().apply {
                vorname = "Mara"
                nachname = "Lindqvist"
                geburtsdatum = "12.04.1991"
                sparte = "zahnzusatz"
            }
        )
        assertEquals(HttpStatus.BAD_REQUEST, missingTokenResponse.statusCode)

        val pdfBytes = ByteArrayOutputStream().use { output ->
            PDDocument().use { document ->
                document.addPage(PDPage())
                document.save(output)
            }
            output.toByteArray()
        }
        val uploadResponse = controller.parseSchufaDokument(
            MockMultipartFile("file", "no-score.pdf", "application/pdf", pdfBytes),
            null,
            null,
            null
        )
        assertEquals(HttpStatus.OK, uploadResponse.statusCode)
        val parsed = uploadResponse.body as SchufaExtraktionResult
        assertFalse(parsed.erkannt)
        assertNull(parsed.bonitaetsScore)

        val invalidDateResponse = controller.starteAntrag(
            AntragRequest().apply {
                vorname = "Mara"
                nachname = "Lindqvist"
                geburtsdatum = "not-a-date"
                sparte = "zahnzusatz"
                bonitaetNachweisToken = parsed.nachweisToken
            }
        )
        assertEquals(HttpStatus.OK, invalidDateResponse.statusCode)

        val invalidDateVariables = variablesCaptor.allValues[0]
        assertEquals("not-a-date", invalidDateVariables["geburtsdatum"])
        assertFalse(invalidDateVariables.containsKey("alter"))
        assertFalse(invalidDateVariables.containsKey("bonitaetsScore"))
        assertEquals(true, invalidDateVariables["manuellePruefungErforderlich"])
        assertEquals("IN_PRUEFUNG", invalidDateVariables["vertragsstatus"])

        val validDateResponse = controller.starteAntrag(
            AntragRequest().apply {
                vorname = "Mara"
                nachname = "Lindqvist"
                geburtsdatum = "12.04.1991"
                sparte = "zahnzusatz"
                bonitaetNachweisToken = parsed.nachweisToken
            }
        )
        assertEquals(HttpStatus.OK, validDateResponse.statusCode)

        val validDateVariables = variablesCaptor.allValues[1]
        assertEquals("1991-04-12", validDateVariables["geburtsdatum"])
        assertTrue(validDateVariables["alter"] is Int)
        assertEquals(true, validDateVariables["manuellePruefungErforderlich"])
    }

    @Suppress("UNCHECKED_CAST")
    private fun mockCamunda(): Pair<CamundaClient, ArgumentCaptor<Map<String, Any>>> {
        val camundaClient = mock(CamundaClient::class.java)
        val step1 = mock(CreateProcessInstanceCommandStep1::class.java)
        val step2 = mock(CreateProcessInstanceCommandStep1.CreateProcessInstanceCommandStep2::class.java)
        val step3 = mock(CreateProcessInstanceCommandStep1.CreateProcessInstanceCommandStep3::class.java)
        val future = mock(CamundaFuture::class.java) as CamundaFuture<ProcessInstanceEvent>
        val event = mock(ProcessInstanceEvent::class.java)
        `when`(event.processInstanceKey).thenReturn(987654321L)
        `when`(future.join()).thenReturn(event)
        `when`(camundaClient.newCreateInstanceCommand()).thenReturn(step1)
        `when`(step1.bpmnProcessId("BPA-C-Online-Gesundheit")).thenReturn(step2)
        `when`(step2.latestVersion()).thenReturn(step3)

        val variablesCaptor = ArgumentCaptor.forClass(Map::class.java) as ArgumentCaptor<Map<String, Any>>
        `when`(step3.variables(variablesCaptor.capture())).thenReturn(step3)
        `when`(step3.send()).thenReturn(future)
        return camundaClient to variablesCaptor
    }

    private fun <T> anyObject(fallback: T): T {
        any<T>()
        return fallback
    }
}
