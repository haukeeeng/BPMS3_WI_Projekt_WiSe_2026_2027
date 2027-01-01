package de.thkoeln.bpalab.kundendatensystem.versicherung.jobworker

import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Tarif
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.VertragDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.TarifRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.MailNotificationService
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.VertragService
import io.camunda.client.api.response.ActivatedJob
import io.camunda.client.api.worker.JobClient
import java.math.BigDecimal
import java.util.Optional
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertThrows
import org.junit.jupiter.api.Test
import org.mockito.Mockito
import org.springframework.mail.MailSendException

class VertragJobWorkerTest {

    @Test
    fun `invalid supplied tariff ID fails instead of silently omitting it`() {
        val job = Mockito.mock(ActivatedJob::class.java)
        Mockito.`when`(job.type).thenReturn("create-vertrag")
        Mockito.`when`(job.variables).thenReturn("{}")
        Mockito.`when`(job.variablesAsMap).thenReturn(
            mutableMapOf<String, Any>("tarifID" to "not-a-number")
        )

        val vertragService = Mockito.mock(VertragService::class.java)
        val tarifRepository = Mockito.mock(TarifRepository::class.java)

        assertThrows(IllegalArgumentException::class.java) {
            CreateVertragJobHandler(vertragService, tarifRepository).handle(
                Mockito.mock(JobClient::class.java),
                job
            )
        }

        Mockito.verifyNoInteractions(vertragService)
    }

    @Test
    fun `pflege surcharge is added to an explicit annual base instead of an existing total`() {
        val tarifRepository = Mockito.mock(TarifRepository::class.java)
        val variables = mutableMapOf<String, Any?>(
            "basisJahrespraemie" to "950.00",
            "pflegeZuschlagJahrEuro" to "45,50",
            "berechneteJahrespraemie" to "999.99"
        )

        val result = resolveAnnualPremium(variables, tarifRepository)

        assertEquals(BigDecimal("995.50"), result)
        assertEquals(BigDecimal("950.00"), variables["basisJahrespraemie"])
        assertEquals(BigDecimal("45.50"), variables["pflegeZuschlagJahrEuro"])
        assertEquals(BigDecimal("995.50"), variables["berechneteJahrespraemie"])
        Mockito.verifyNoInteractions(tarifRepository)
    }

    @Test
    fun `Zahnzusatz surcharge is added to an explicit annual base instead of an existing total`() {
        val tarifRepository = Mockito.mock(TarifRepository::class.java)
        val variables = mutableMapOf<String, Any?>(
            "basisJahrespraemie" to "950.00",
            "zahnZuschlagJahrEuro" to "45,50",
            "berechneteJahrespraemie" to "999.99"
        )

        val result = resolveAnnualPremium(variables, tarifRepository)

        assertEquals(BigDecimal("995.50"), result)
        assertEquals(BigDecimal("950.00"), variables["basisJahrespraemie"])
        assertEquals(BigDecimal("45.50"), variables["zahnZuschlagJahrEuro"])
        assertEquals(BigDecimal("995.50"), variables["berechneteJahrespraemie"])
        Mockito.verifyNoInteractions(tarifRepository)
    }

    @Test
    fun `both supplementary surcharges are added to the same annual base`() {
        val variables = mutableMapOf<String, Any?>(
            "basisJahrespraemie" to "950.00",
            "pflegeZuschlagJahrEuro" to "20.00",
            "zahnZuschlagJahrEuro" to "45.50"
        )

        assertEquals(BigDecimal("1015.50"), resolveAnnualPremium(variables, Mockito.mock(TarifRepository::class.java)))
    }

    @Test
    fun `Zahnzusatz surcharge uses tariff monthly base when no annual base is supplied`() {
        val tarifRepository = Mockito.mock(TarifRepository::class.java)
        val tarif = Tarif().apply {
            grundpraemieMonatlich = BigDecimal("100.00")
        }
        Mockito.`when`(tarifRepository.findById(5L)).thenReturn(Optional.of(tarif))
        val variables = mutableMapOf<String, Any?>(
            "tarifID" to "5",
            "zahnZuschlagJahrEuro" to "45.50"
        )

        assertEquals(BigDecimal("1245.50"), resolveAnnualPremium(variables, tarifRepository))
        assertEquals(BigDecimal("1200.00"), variables["basisJahrespraemie"])
    }

    @Test
    fun `CreateVertragJobHandler passes zahnzusatzDetailsId to VertragService`() {
        var createdDTO: VertragDTO? = null
        val vertragService = Mockito.mock(VertragService::class.java) { invocation ->
            when (invocation.method.name) {
                "create" -> {
                    createdDTO = invocation.getArgument(0)
                    11L
                }
                "get" -> VertragDTO()
                else -> Mockito.RETURNS_DEFAULTS.answer(invocation)
            }
        }
        val tarifRepository = Mockito.mock(TarifRepository::class.java)

        val job = Mockito.mock(ActivatedJob::class.java)
        Mockito.`when`(job.type).thenReturn("create-vertrag")
        Mockito.`when`(job.variables).thenReturn("{}")
        Mockito.`when`(job.variablesAsMap).thenReturn(
            mutableMapOf<String, Any>(
                "kundennummer" to "customer-1",
                "zahnzusatzDetailsId" to "79",
                "gesundheitsdatenId" to "84",
                "versicherungsbeginn" to "2027-01-15",
                "selbstbeteiligung" to BigDecimal("250.00"),
                "vertragsstatus" to "AKTIVIERT",
                "manuellePruefungErforderlich" to true
            )
        )
        Mockito.`when`(job.key).thenReturn(1L)
        val client = Mockito.mock(JobClient::class.java, Mockito.RETURNS_DEEP_STUBS)

        CreateVertragJobHandler(vertragService, tarifRepository).handle(client, job)

        assertEquals(79L, createdDTO?.zahnzusatzDetailsId)
        assertEquals(84L, createdDTO?.gesundheitsdatenId)
        assertEquals("2027-01-15", createdDTO?.versicherungsbeginn)
        assertEquals(BigDecimal("250.00"), createdDTO?.selbstbeteiligung)
        assertEquals("IN_PRUEFUNG", createdDTO?.status?.name)
    }

    @Test
    fun `NotifyKundeJobHandler sends the manual review mail before completing the job`() {
        val mailService = Mockito.mock(MailNotificationService::class.java)
        val job = Mockito.mock(ActivatedJob::class.java)
        Mockito.`when`(job.type).thenReturn("notify-kunde")
        Mockito.`when`(job.key).thenReturn(27L)
        Mockito.`when`(job.variablesAsMap).thenReturn(
            mutableMapOf<String, Any>(
                "vertragsstatus" to "AKTIVIERT",
                "manuellePruefungErforderlich" to true,
                "vorname" to "Mara",
                "nachname" to "Lindqvist",
                "email" to "mara@example.de",
                "vertragIdBackup" to "10042"
            )
        )
        val client = Mockito.mock(JobClient::class.java, Mockito.RETURNS_DEEP_STUBS)

        NotifyKundeJobHandler(mailService).handle(client, job)

        Mockito.verify(mailService).sendPruefungEingangMail("Mara Lindqvist", "mara@example.de", "10042")
        Mockito.verify(client).newCompleteCommand(27L)
    }

    @Test
    fun `NotifyKundeJobHandler leaves the Zeebe job incomplete when SMTP fails`() {
        val mailService = Mockito.mock(MailNotificationService::class.java)
        Mockito.doThrow(MailSendException("Connection refused"))
            .`when`(mailService).sendPruefungEingangMail("Kundin oder Kunde", "mara@example.de", null)
        val job = Mockito.mock(ActivatedJob::class.java)
        Mockito.`when`(job.type).thenReturn("notify-kunde")
        Mockito.`when`(job.key).thenReturn(28L)
        Mockito.`when`(job.variablesAsMap).thenReturn(
            mutableMapOf<String, Any>(
                "vertragsstatus" to "IN_PRUEFUNG",
                "email" to "mara@example.de"
            )
        )
        val client = Mockito.mock(JobClient::class.java, Mockito.RETURNS_DEEP_STUBS)

        assertThrows(MailSendException::class.java) {
            NotifyKundeJobHandler(mailService).handle(client, job)
        }
        Mockito.verify(client, Mockito.never()).newCompleteCommand(28L)
    }

    @Test
    fun `pflege surcharge uses tariff monthly base when no explicit annual base exists`() {
        val tarifRepository = Mockito.mock(TarifRepository::class.java)
        val tarif = Tarif().apply {
            grundpraemieMonatlich = BigDecimal("100.00")
        }
        Mockito.`when`(tarifRepository.findById(5L)).thenReturn(Optional.of(tarif))
        val variables = mutableMapOf<String, Any?>(
            "tarifID" to "5",
            "pflegeZuschlagJahrEuro" to 75.25,
            "berechneteJahrespraemie" to "5000.00"
        )

        val result = resolveAnnualPremium(variables, tarifRepository)

        assertEquals(BigDecimal("1275.25"), result)
        assertEquals(BigDecimal("1200.00"), variables["basisJahrespraemie"])
        assertEquals(BigDecimal("1275.25"), variables["berechneteJahrespraemie"])
    }

    @Test
    fun `invalid Pflege surcharge fails rather than falling back to an old total`() {
        val tarifRepository = Mockito.mock(TarifRepository::class.java)
        val variables = mutableMapOf<String, Any?>(
            "berechneteJahrespraemie" to "999.99",
            "pflegeZuschlagJahrEuro" to "invalid"
        )

        assertThrows(IllegalArgumentException::class.java) {
            resolveAnnualPremium(variables, tarifRepository)
        }
        Mockito.verifyNoInteractions(tarifRepository)
    }

    @Test
    fun `existing total remains authoritative when no Pflege surcharge is supplied`() {
        val tarifRepository = Mockito.mock(TarifRepository::class.java)
        val variables = mutableMapOf<String, Any?>(
            "berechneteJahrespraemie" to "800.00",
            "hausratJahrespraemieEuro" to "400.00"
        )

        assertEquals(BigDecimal("800.00"), resolveAnnualPremium(variables, tarifRepository))
        Mockito.verifyNoInteractions(tarifRepository)
    }

    @Test
    fun `Hausrat DMN total is not increased by a seeded tariff base`() {
        val tarifRepository = Mockito.mock(TarifRepository::class.java)
        val variables = mutableMapOf<String, Any?>(
            "basisJahrespraemie" to "75.00",
            "hausratJahrespraemieEuro" to "110.00"
        )

        assertEquals(BigDecimal("110.00"), resolveAnnualPremium(variables, tarifRepository))
        assertEquals(BigDecimal.ZERO, variables["basisJahrespraemie"])
        assertEquals(BigDecimal("110.00"), variables["dmnZuschlagJahrEuro"])
        Mockito.verifyNoInteractions(tarifRepository)
    }

    @Test
    fun `PHV DMN total is not increased by a seeded tariff base`() {
        val tarifRepository = Mockito.mock(TarifRepository::class.java)
        val variables = mutableMapOf<String, Any?>(
            "basisJahrespraemie" to "50.00",
            "phvJahrespraemieEuro" to "55.00"
        )

        assertEquals(BigDecimal("55.00"), resolveAnnualPremium(variables, tarifRepository))
        assertEquals(BigDecimal.ZERO, variables["basisJahrespraemie"])
        assertEquals(BigDecimal("55.00"), variables["dmnZuschlagJahrEuro"])
        Mockito.verifyNoInteractions(tarifRepository)
    }
}
