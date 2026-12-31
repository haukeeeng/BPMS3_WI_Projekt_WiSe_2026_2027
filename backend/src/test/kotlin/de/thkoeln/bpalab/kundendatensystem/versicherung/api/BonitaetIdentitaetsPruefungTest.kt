package de.thkoeln.bpalab.kundendatensystem.versicherung.api

import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Tarif
import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Versicherungssparte
import de.thkoeln.bpalab.kundendatensystem.versicherung.jobworker.CreateVertragJobHandler
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.VertragDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.VertragsStatus
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.GesundheitsdatenDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.TarifRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.VersicherungssparteRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.VertragRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.MailNotificationService
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.GesundheitsdatenService
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.SchufaExtraktionResult
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.SchufaPdfParserService
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.VertragService
import io.camunda.client.CamundaClient
import io.camunda.client.api.CamundaFuture
import io.camunda.client.api.command.CompleteJobCommandStep1
import io.camunda.client.api.command.CreateProcessInstanceCommandStep1
import io.camunda.client.api.response.ActivatedJob
import io.camunda.client.api.response.CompleteJobResponse
import io.camunda.client.api.response.ProcessInstanceEvent
import io.camunda.client.api.worker.JobClient
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertNotNull
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import org.mockito.ArgumentCaptor
import org.mockito.ArgumentMatchers.any
import org.mockito.ArgumentMatchers.anyLong
import org.mockito.Mockito.mock
import org.mockito.Mockito.`when`
import org.springframework.http.HttpStatus
import org.springframework.mock.web.MockMultipartFile
import java.math.BigDecimal
import java.nio.file.Files
import java.nio.file.Path

class BonitaetIdentitaetsPruefungTest {

    private val parserService = SchufaPdfParserService()

    @Test
    fun `abweichender Name im PDF bonitaet_beispiel_abweichung_91 erzwingt IN_PRUEFUNG und verhindert AKTIVIERT`() {
        val sparteEntity = Versicherungssparte().apply {
            id = 1L
            name = "Gesundheit"
        }
        val tarif = Tarif().apply {
            id = 10L
            tarifName = "Zahnzusatz"
            tarifvariante = "Komfort"
            grundpraemieMonatlich = BigDecimal("24.90")
            deckungssumme = BigDecimal("5000.00")
            versicherungssparte = sparteEntity
        }

        val sparteRepo = mock(VersicherungssparteRepository::class.java)
        `when`(sparteRepo.findAll()).thenReturn(listOf(sparteEntity))

        val tarifRepo = mock(TarifRepository::class.java)
        `when`(tarifRepo.findByVersicherungssparteId(1L)).thenReturn(listOf(tarif))

        val vertragRepo = mock(VertragRepository::class.java)
        val vertragService = mock(VertragService::class.java)
        val gesundheitsdatenService = mock(GesundheitsdatenService::class.java)
        `when`(gesundheitsdatenService.create(anyObject(GesundheitsdatenDTO()))).thenReturn(81L)

        val camundaClient = mock(CamundaClient::class.java)
        val step1 = mock(CreateProcessInstanceCommandStep1::class.java)
        val step2 = mock(CreateProcessInstanceCommandStep1.CreateProcessInstanceCommandStep2::class.java)
        val step3 = mock(CreateProcessInstanceCommandStep1.CreateProcessInstanceCommandStep3::class.java)
        val future = mock(CamundaFuture::class.java) as CamundaFuture<ProcessInstanceEvent>
        val instanceEvent = mock(ProcessInstanceEvent::class.java)

        `when`(instanceEvent.processInstanceKey).thenReturn(987654321L)
        `when`(future.join()).thenReturn(instanceEvent)
        `when`(camundaClient.newCreateInstanceCommand()).thenReturn(step1)
        `when`(step1.bpmnProcessId("BPA-C-Online-Gesundheit")).thenReturn(step2)
        `when`(step2.latestVersion()).thenReturn(step3)

        @Suppress("UNCHECKED_CAST")
        val variablesCaptor: ArgumentCaptor<Map<String, Any>> =
            ArgumentCaptor.forClass(Map::class.java) as ArgumentCaptor<Map<String, Any>>
        `when`(step3.variables(variablesCaptor.capture())).thenReturn(step3)
        `when`(step3.send()).thenReturn(future)

        val controller = AntragRestController(
            camundaClient = camundaClient,
            versicherungssparteRepository = sparteRepo,
            tarifRepository = tarifRepo,
            vertragRepository = vertragRepo,
            vertragService = vertragService,
            schufaPdfParserService = parserService,
            gesundheitsdatenService = gesundheitsdatenService,
            mailNotificationService = mock(MailNotificationService::class.java),
            onboardingProcessId = "BPA-C-Online-Gesundheit",
            rueckgewinnungProcessId = "BPA-C-Rueckgewinnung",
            camundaRestAddress = "http://localhost:8080"
        )

        val repoRoot = Path.of("").toAbsolutePath().let { cwd ->
            if (cwd.fileName?.toString() == "backend") cwd.parent else cwd
        }
        val pdfBytes = Files.readAllBytes(repoRoot.resolve("demo-dokumente/bonitaet_beispiel_abweichung_91.pdf"))
        val multipartFile = MockMultipartFile(
            "file",
            "bonitaet_beispiel_abweichung_91.pdf",
            "application/pdf",
            pdfBytes
        )

        val uploadResponse = controller.parseSchufaDokument(multipartFile, null, null, null)
        assertEquals(HttpStatus.OK, uploadResponse.statusCode)
        val parsed = uploadResponse.body as SchufaExtraktionResult
        assertNotNull(parsed.nachweisToken)
        assertEquals("Erika", parsed.vorname)
        assertEquals("Musterfrau", parsed.nachname)
        assertEquals(91, parsed.bonitaetsScore)

        val request = AntragRequest().apply {
            vorname = "Mara"
            nachname = "Lindqvist"
            geburtsdatum = "1991-04-12"
            sparte = "Gesundheit"
            tarifName = "Zahnzusatz"
            tarifvariante = "Komfort"
            bonitaetNachweisToken = parsed.nachweisToken
            bonitaetDokumentName = parsed.dokumentName
            bonitaetPdfVorname = parsed.vorname
            bonitaetPdfNachname = parsed.nachname
            bonitaetPdfGeburtsdatum = parsed.geburtsdatum
        }

        val startResponse = controller.starteAntrag(request)
        assertEquals(HttpStatus.OK, startResponse.statusCode)

        val capturedVars = variablesCaptor.value
        assertEquals(true, capturedVars["manuellePruefungErforderlich"])
        assertEquals(91, capturedVars["bonitaetsScore"])
        val hinweis = capturedVars["bonitaetAbweichungHinweis"]?.toString().orEmpty()
        assertTrue(hinweis.contains("Namensabweichung"), "Namensabweichung muss vermerkt sein: $hinweis")
        assertTrue(hinweis.contains("Geburtsdatumsabweichung"), "Geburtsdatumsabweichung muss vermerkt sein: $hinweis")

        // Simuliert den nachgelagerten CreateVertragJobHandler-Guard (selbst falls DMN AKTIVIERT geliefert haette)
        var savedDto: VertragDTO? = null
        `when`(vertragService.create(anyObject(VertragDTO()))).thenAnswer { invocation ->
            val dto = invocation.getArgument<VertragDTO>(0)
            savedDto = dto
            10001L
        }
        `when`(vertragService.get(10001L)).thenAnswer {
            savedDto!!.apply { id = 10001L }
        }

        val workerVariables = HashMap(capturedVars)
        workerVariables["kundennummer"] = "00000001"
        workerVariables["vertragsstatus"] = "AKTIVIERT"

        val job = mock(ActivatedJob::class.java)
        `when`(job.key).thenReturn(111L)
        `when`(job.processInstanceKey).thenReturn(987654321L)
        `when`(job.type).thenReturn("createVertragBPA-C")
        `when`(job.variables).thenReturn("{}")
        `when`(job.variablesAsMap).thenReturn(workerVariables)

        val jobClient = mock(JobClient::class.java)
        val completeStep = mock(CompleteJobCommandStep1::class.java)
        @Suppress("UNCHECKED_CAST")
        val completeFuture = mock(CamundaFuture::class.java) as CamundaFuture<CompleteJobResponse>
        `when`(jobClient.newCompleteCommand(anyLong())).thenReturn(completeStep)
        `when`(completeStep.variables(any<Map<String, Any>>())).thenReturn(completeStep)
        `when`(completeStep.send()).thenReturn(completeFuture)

        CreateVertragJobHandler(vertragService, mock(TarifRepository::class.java)).handle(jobClient, job)

        assertNotNull(savedDto)
        assertEquals(VertragsStatus.IN_PRUEFUNG, savedDto!!.status)
        assertEquals("IN_PRUEFUNG", workerVariables["vertragsstatus"])
        assertTrue(savedDto!!.bonitaetAbweichungHinweis.orEmpty().contains("Namensabweichung"))
    }

    private fun <T> anyObject(fallback: T): T {
        any<T>()
        return fallback
    }

    @Test
    fun `identische Personendaten wie Nachweis ohne Korrekturwunsch bleiben ohne Abweichung`() {
        val outcomeOk = AntragRestController.evaluateIdentityCheck(
            antragVorname = "Mara",
            antragNachname = "Lindqvist",
            antragGeburtsdatum = "1991-04-12",
            dokumentName = "bonitaet_beispiel_top_96.pdf",
            pdfVorname = "Mara",
            pdfNachname = "Lindqvist",
            pdfGeburtsdatum = "1991-04-12",
            korrekturHinweis = null
        )
        assertFalse(outcomeOk.manuellePruefungErforderlich)
        assertNull(outcomeOk.bonitaetAbweichungHinweis)

        val outcomeBirthMismatch = AntragRestController.evaluateIdentityCheck(
            antragVorname = "Erika",
            antragNachname = "Musterfrau",
            antragGeburtsdatum = "1991-04-12",
            dokumentName = "bonitaet_beispiel_abweichung_91.pdf",
            pdfVorname = "Erika",
            pdfNachname = "Musterfrau",
            pdfGeburtsdatum = "1988-08-24",
            korrekturHinweis = null
        )
        assertTrue(outcomeBirthMismatch.manuellePruefungErforderlich)
        assertTrue(outcomeBirthMismatch.bonitaetAbweichungHinweis.orEmpty().contains("Geburtsdatumsabweichung"))
    }
}
