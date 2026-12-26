package de.thkoeln.bpalab.kundendatensystem.versicherung.jobworker

import de.thkoeln.bpalab.kundendatensystem.versicherung.model.HausratDetailsDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.HausratDetailsRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.VertragRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.HausratDetailsService
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.Test

class HausratJobWorkerTest {

    @Test
    fun `creates details and returns normalized DMN inputs`() {
        val service = CapturingHausratDetailsService()
        val handler = SaveHausratDetailsJobHandler(service)
        val variables = mutableMapOf<String, Any?>(
            "wohnflaecheQm" to "85",
            "gebaeudeart" to "reihenhaus",
            "bauartklasse" to "not-a-class",
            "wohnungslage" to "OBERE_ETAGEN",
            "sicherheitsstandard" to "vds_alarmanlage",
            "vorschaedenArt" to " Sturm ",
            "fahrraddiebstahlAktiv" to "false",
            "fahrraddiebstahlSumme" to "5000",
            "elementarschaedenAktiv" to true
        )

        val result = handler.processVariables(variables)

        assertEquals(85, service.createdDetails?.wohnflaecheQm)
        assertEquals(0, service.createdDetails?.vorschadenAnzahl)
        assertEquals("Sturm", service.createdDetails?.vorschadenArt)
        assertNull(service.createdDetails?.bauartklasse)
        assertNull(service.createdDetails?.fahrraddiebstahlSumme)
        assertEquals(false, service.createdDetails?.fahrraddiebstahlAktiv)
        assertEquals(41L, result["hausratDetailsId"])
        assertEquals("REIHENHAUS", result["gebaeudeart"])
        assertNull(result["bauartklasse"])
        assertEquals(0, result["vorschaedenAnzahl"])
        assertEquals(0, result["vorschadenAnzahl"])
        assertEquals("Sturm", result["vorschaedenArt"])
        assertEquals("Sturm", result["vorschadenArt"])
        assertNull(result["fahrraddiebstahlSumme"])
        assertEquals(false, result["glasbruchAktiv"])
    }

    @Test
    fun `updates details when an id is provided`() {
        val service = CapturingHausratDetailsService()
        val handler = SaveHausratDetailsJobHandler(service)
        val variables = mutableMapOf<String, Any?>(
            "hausratDetailsId" to "52",
            "vorschaedenAnzahl" to 2,
            "fahrraddiebstahlAktiv" to true,
            "fahrraddiebstahlSumme" to "1250.50"
        )

        val result = handler.processVariables(variables)

        assertEquals(52L, service.updatedId)
        assertEquals(2, service.updatedDetails?.vorschadenAnzahl)
        assertEquals("1250.50".toBigDecimal(), service.updatedDetails?.fahrraddiebstahlSumme)
        assertEquals(52L, result["hausratDetailsId"])
    }

    private class CapturingHausratDetailsService : HausratDetailsService(
        org.mockito.Mockito.mock(HausratDetailsRepository::class.java),
        org.mockito.Mockito.mock(VertragRepository::class.java)
    ) {
        var createdDetails: HausratDetailsDTO? = null
        var updatedId: Long? = null
        var updatedDetails: HausratDetailsDTO? = null

        override fun create(dto: HausratDetailsDTO): Long {
            createdDetails = dto
            return 41L
        }

        override fun update(id: Long, dto: HausratDetailsDTO) {
            updatedId = id
            updatedDetails = dto
        }
    }
}
