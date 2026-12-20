package de.thkoeln.bpalab.kundendatensystem.versicherung.jobworker

import de.thkoeln.bpalab.kundendatensystem.versicherung.model.ZahnzusatzDetailsDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.VertragRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.ZahnzusatzDetailsRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.ZahnzusatzDetailsService
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.Assertions.assertThrows
import org.junit.jupiter.api.Test
import org.mockito.Mockito

class ZahnzusatzJobWorkerTest {

    @Test
    fun `creates details and returns normalized form variables`() {
        val service = CapturingZahnzusatzDetailsService()
        val handler = SaveZahnzusatzDetailsJobHandler(service)
        val variables = mutableMapOf<String, Any?>(
            "fehlendeZaehneAnzahl" to "2",
            "vorhandenerZahnersatzAnzahl" to 1.0,
            "zahnersatzErneuerungsbeduerftig" to "true",
            "angerateneBehandlungen" to true,
            "angerateneBehandlungenDetails" to "  Krone erneuern  ",
            "zahnfehlstellungenVorhanden" to false,
            "kieferorthopaedieGeplant" to "0",
            "laufendeBehandlung" to 1,
            "gewuenschterErstattungssatzProzent" to "90",
            "knirscherschieneVerordnet" to false,
            "parodontoseBehandlung" to "yes"
        )

        val result = handler.processVariables(variables)

        assertEquals(2, service.createdDetails?.fehlendeZaehneAnzahl)
        assertEquals(1, service.createdDetails?.vorhandenerZahnersatzAnzahl)
        assertEquals(true, service.createdDetails?.zahnersatzErneuerungsbeduerftig)
        assertEquals("Krone erneuern", service.createdDetails?.angerateneBehandlungenDetails)
        assertEquals("90", service.createdDetails?.gewuenschterErstattungssatzProzent)
        assertEquals(true, service.createdDetails?.parodontoseBehandlung)
        assertEquals(43L, result["zahnzusatzDetailsId"])
        assertEquals(2, result["fehlendeZaehneAnzahl"])
        assertEquals(true, result["angerateneBehandlungen"])
    }

    @Test
    fun `updates details and clears hidden treatment details`() {
        val service = CapturingZahnzusatzDetailsService()
        val handler = SaveZahnzusatzDetailsJobHandler(service)

        val result = handler.processVariables(
            mutableMapOf(
                "zahnzusatzDetailsId" to "52",
                "angerateneBehandlungen" to false,
                "angerateneBehandlungenDetails" to "stale hidden value",
                "fehlendeZaehneAnzahl" to 0
            )
        )

        assertEquals(52L, service.updatedId)
        assertNull(service.updatedDetails?.angerateneBehandlungenDetails)
        assertEquals(52L, result["zahnzusatzDetailsId"])
    }

    @Test
    fun `rejects invalid counts booleans reimbursement rates and IDs`() {
        val handler = SaveZahnzusatzDetailsJobHandler(CapturingZahnzusatzDetailsService())

        assertThrows(IllegalArgumentException::class.java) {
            handler.processVariables(mutableMapOf("fehlendeZaehneAnzahl" to 1.5))
        }
        assertThrows(IllegalArgumentException::class.java) {
            handler.processVariables(mutableMapOf("vorhandenerZahnersatzAnzahl" to -1))
        }
        assertThrows(IllegalArgumentException::class.java) {
            handler.processVariables(mutableMapOf("laufendeBehandlung" to "maybe"))
        }
        assertThrows(IllegalArgumentException::class.java) {
            handler.processVariables(mutableMapOf("gewuenschterErstattungssatzProzent" to "75"))
        }
        assertThrows(IllegalArgumentException::class.java) {
            handler.processVariables(mutableMapOf("zahnzusatzDetailsId" to "0"))
        }
    }

    private class CapturingZahnzusatzDetailsService : ZahnzusatzDetailsService(
        Mockito.mock(ZahnzusatzDetailsRepository::class.java),
        Mockito.mock(VertragRepository::class.java)
    ) {
        var createdDetails: ZahnzusatzDetailsDTO? = null
        var updatedId: Long? = null
        var updatedDetails: ZahnzusatzDetailsDTO? = null

        override fun create(dto: ZahnzusatzDetailsDTO): Long {
            createdDetails = dto
            return 43L
        }

        override fun update(id: Long, dto: ZahnzusatzDetailsDTO) {
            updatedId = id
            updatedDetails = dto
        }
    }
}
