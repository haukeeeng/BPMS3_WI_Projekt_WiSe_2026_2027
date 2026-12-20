package de.thkoeln.bpalab.kundendatensystem.versicherung.jobworker

import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Tarif
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.VertragDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.TarifRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.VertragService
import io.camunda.client.api.response.ActivatedJob
import io.camunda.client.api.worker.JobClient
import java.math.BigDecimal
import java.util.Optional
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertThrows
import org.junit.jupiter.api.Test
import org.mockito.Mockito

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
                "zahnzusatzDetailsId" to "79"
            )
        )
        Mockito.`when`(job.key).thenReturn(1L)
        val client = Mockito.mock(JobClient::class.java, Mockito.RETURNS_DEEP_STUBS)

        CreateVertragJobHandler(vertragService, tarifRepository).handle(client, job)

        assertEquals(79L, createdDTO?.zahnzusatzDetailsId)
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
}
