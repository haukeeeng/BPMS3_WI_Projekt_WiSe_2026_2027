package de.thkoeln.bpalab.kundendatensystem.versicherung.jobworker

import de.thkoeln.bpalab.kundendatensystem.versicherung.model.PflegeVersorgungsart
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.PflegegradStatus
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.PflegezusatzDetailsDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.PflegezusatzDetailsRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.VertragRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.PflegezusatzDetailsService
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.Assertions.assertThrows
import org.junit.jupiter.api.Test
import org.mockito.Mockito

class PflegezusatzJobWorkerTest {

    @Test
    fun `creates details and returns normalized form variables`() {
        val service = CapturingPflegezusatzDetailsService()
        val handler = SavePflegezusatzDetailsJobHandler(service)
        val variables = mutableMapOf<String, Any?>(
            "pflegegradStatus" to "pflegegrad_2",
            "einschraenkungenAlltag" to "true",
            "einschraenkungenDetails" to " Hilfe beim Einkauf ",
            "schwerbehindertenausweis" to 1,
            "fruehererAntragAbgelehnt" to "false",
            "vorversicherungPflegeVorhanden" to true,
            "versorgungsart" to "ambulant_zu_hause",
            "gewuenschteMonatsrente" to "1250,50",
            "gewuenschterTagessatz" to 40,
            "dynamikAktiv" to false
        )

        val result = handler.processVariables(variables)

        assertEquals(PflegegradStatus.PFLEGEGRAD_2, service.createdDetails?.pflegegradStatus)
        assertEquals(true, service.createdDetails?.einschraenkungenAlltag)
        assertEquals("Hilfe beim Einkauf", service.createdDetails?.einschraenkungenDetails)
        assertEquals(true, service.createdDetails?.schwerbehindertenausweis)
        assertEquals(false, service.createdDetails?.fruehererAntragAbgelehnt)
        assertEquals(PflegeVersorgungsart.AMBULANT_ZU_HAUSE, service.createdDetails?.versorgungsart)
        assertEquals("1250.50".toBigDecimal(), service.createdDetails?.gewuenschteMonatsrente)
        assertEquals("40".toBigDecimal(), service.createdDetails?.gewuenschterTagessatz)
        assertEquals(41L, result["pflegezusatzDetailsId"])
        assertEquals("PFLEGEGRAD_2", result["pflegegradStatus"])
        assertEquals("AMBULANT_ZU_HAUSE", result["versorgungsart"])
    }

    @Test
    fun `updates details using the supplied positive ID`() {
        val service = CapturingPflegezusatzDetailsService()
        val handler = SavePflegezusatzDetailsJobHandler(service)

        val result = handler.processVariables(
            mutableMapOf(
                "pflegezusatzDetailsId" to "52",
                "einschraenkungenAlltag" to false,
                "einschraenkungenDetails" to "stale hidden value",
                "gewuenschterTagessatz" to "20.00"
            )
        )

        assertEquals(52L, service.updatedId)
        assertNull(service.updatedDetails?.einschraenkungenDetails)
        assertEquals("20.00".toBigDecimal(), service.updatedDetails?.gewuenschterTagessatz)
        assertEquals(52L, result["pflegezusatzDetailsId"])
    }

    @Test
    fun `rejects invalid enum boolean amount and details ID values`() {
        val handler = SavePflegezusatzDetailsJobHandler(CapturingPflegezusatzDetailsService())

        assertThrows(IllegalArgumentException::class.java) {
            handler.processVariables(mutableMapOf("pflegegradStatus" to "pflegegrad_9"))
        }
        assertThrows(IllegalArgumentException::class.java) {
            handler.processVariables(mutableMapOf("dynamikAktiv" to "sometimes"))
        }
        assertThrows(IllegalArgumentException::class.java) {
            handler.processVariables(mutableMapOf("gewuenschteMonatsrente" to "-1"))
        }
        assertThrows(IllegalArgumentException::class.java) {
            handler.processVariables(mutableMapOf("pflegezusatzDetailsId" to "0"))
        }
    }

    private class CapturingPflegezusatzDetailsService : PflegezusatzDetailsService(
        Mockito.mock(PflegezusatzDetailsRepository::class.java),
        Mockito.mock(VertragRepository::class.java)
    ) {
        var createdDetails: PflegezusatzDetailsDTO? = null
        var updatedId: Long? = null
        var updatedDetails: PflegezusatzDetailsDTO? = null

        override fun create(dto: PflegezusatzDetailsDTO): Long {
            createdDetails = dto
            return 41L
        }

        override fun update(id: Long, dto: PflegezusatzDetailsDTO) {
            updatedId = id
            updatedDetails = dto
        }
    }
}
