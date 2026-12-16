package de.thkoeln.bpalab.kundendatensystem.versicherung.jobworker

import de.thkoeln.bpalab.kundendatensystem.versicherung.model.PhvTarifart
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.PrivathaftpflichtDetailsDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.PrivathaftpflichtDetailsRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.VertragRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.PrivathaftpflichtDetailsService
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.Test

class PrivathaftpflichtJobWorkerTest {

    @Test
    fun `creates details and returns normalized DMN inputs`() {
        val service = CapturingPrivathaftpflichtDetailsService()
        val handler = SavePrivathaftpflichtDetailsJobHandler(service)
        val variables = mutableMapOf<String, Any?>(
            "tarifart" to " paar_familie ",
            "vorversichererSchadenfrei" to "true",
            "vorversicherungGekuendigt" to false,
            "vorschaedenAnzahl" to "2",
            "vorschaedenHoehe" to "1250,50",
            "kleintiereVorhanden" to true,
            "ehrenamtAktiv" to "false",
            "immobilienbesitz" to "1"
        )

        val result = handler.processVariables(variables)

        assertEquals(PhvTarifart.PAAR_FAMILIE, service.createdDetails?.tarifart)
        assertEquals(true, service.createdDetails?.vorversicherungSchadenfrei)
        assertEquals(false, service.createdDetails?.vorversicherungGekuendigt)
        assertEquals(2, service.createdDetails?.vorschadenAnzahl)
        assertEquals("1250.50".toBigDecimal(), service.createdDetails?.vorschadenHoehe)
        assertEquals(41L, result["privathaftpflichtDetailsId"])
        assertEquals("PAAR_FAMILIE", result["tarifart"])
        assertEquals(true, result["vorversichererSchadenfrei"])
        assertEquals(2, result["vorschaedenAnzahl"])
        assertEquals(2, result["vorschadenAnzahl"])
        assertEquals(1250.5, result["vorschaedenHoehe"])
        assertEquals(1250.5, result["vorschadenHoehe"])
        assertEquals(true, result["immobilienbesitz"])
    }

    @Test
    fun `updates details when an id is provided`() {
        val service = CapturingPrivathaftpflichtDetailsService()
        val handler = SavePrivathaftpflichtDetailsJobHandler(service)

        val result = handler.processVariables(
            mutableMapOf(
                "privathaftpflichtDetailsId" to "52",
                "tarifart" to "single",
                "vorschaedenAnzahl" to 3,
                "vorschaedenHoehe" to 2500
            )
        )

        assertEquals(52L, service.updatedId)
        assertEquals(PhvTarifart.SINGLE, service.updatedDetails?.tarifart)
        assertEquals(3, service.updatedDetails?.vorschadenAnzahl)
        assertEquals("2500".toBigDecimal(), service.updatedDetails?.vorschadenHoehe)
        assertEquals(52L, result["privathaftpflichtDetailsId"])
    }

    @Test
    fun `defaults invalid or missing optional values for safe DMN evaluation`() {
        val service = CapturingPrivathaftpflichtDetailsService()
        val handler = SavePrivathaftpflichtDetailsJobHandler(service)

        val result = handler.processVariables(
            mutableMapOf(
                "tarifart" to "not-a-tariff",
                "vorschaedenAnzahl" to "invalid",
                "vorschaedenHoehe" to null,
                "vorversichererSchadenfrei" to null,
                "vorversicherungGekuendigt" to null,
                "kleintiereVorhanden" to null,
                "ehrenamtAktiv" to null,
                "immobilienbesitz" to null
            )
        )

        assertNull(service.createdDetails?.tarifart)
        assertEquals(0, service.createdDetails?.vorschadenAnzahl)
        assertEquals(java.math.BigDecimal.ZERO, service.createdDetails?.vorschadenHoehe)
        assertEquals(0, result["vorschaedenAnzahl"])
        assertEquals(0.0, result["vorschaedenHoehe"])
        assertEquals(false, result["vorversichererSchadenfrei"])
        assertEquals(false, result["vorversicherungGekuendigt"])
        assertEquals(false, result["kleintiereVorhanden"])
        assertEquals(false, result["ehrenamtAktiv"])
        assertEquals(false, result["immobilienbesitz"])
    }

    private class CapturingPrivathaftpflichtDetailsService : PrivathaftpflichtDetailsService(
        org.mockito.Mockito.mock(PrivathaftpflichtDetailsRepository::class.java),
        org.mockito.Mockito.mock(VertragRepository::class.java)
    ) {
        var createdDetails: PrivathaftpflichtDetailsDTO? = null
        var updatedId: Long? = null
        var updatedDetails: PrivathaftpflichtDetailsDTO? = null

        override fun create(dto: PrivathaftpflichtDetailsDTO): Long {
            createdDetails = dto
            return 41L
        }

        override fun update(id: Long, dto: PrivathaftpflichtDetailsDTO) {
            updatedId = id
            updatedDetails = dto
        }
    }
}
