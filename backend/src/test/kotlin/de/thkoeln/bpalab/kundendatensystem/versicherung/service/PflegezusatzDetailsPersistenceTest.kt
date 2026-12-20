package de.thkoeln.bpalab.kundendatensystem.versicherung.service

import de.thkoeln.bpalab.kundendatensystem.versicherung.model.PflegeVersorgungsart
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.PflegegradStatus
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.PflegezusatzDetailsDTO
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest
import org.springframework.context.annotation.Import

@DataJpaTest
@Import(PflegezusatzDetailsService::class)
class PflegezusatzDetailsPersistenceTest {

    @Autowired
    private lateinit var pflegezusatzDetailsService: PflegezusatzDetailsService

    @Test
    fun `persists and reloads Pflege details`() {
        val dto = PflegezusatzDetailsDTO().apply {
            pflegegradStatus = PflegegradStatus.PFLEGEGRAD_3
            einschraenkungenAlltag = true
            einschraenkungenDetails = "Unterstützung bei der Körperpflege"
            schwerbehindertenausweis = true
            fruehererAntragAbgelehnt = false
            vorversicherungPflegeVorhanden = true
            versorgungsart = PflegeVersorgungsart.AMBULANT_UND_STATIONAER
            gewuenschteMonatsrente = "1350.50".toBigDecimal()
            gewuenschterTagessatz = "45.00".toBigDecimal()
            dynamikAktiv = true
        }

        val id = pflegezusatzDetailsService.create(dto)
        val reloaded = pflegezusatzDetailsService.`get`(id)

        assertEquals(PflegegradStatus.PFLEGEGRAD_3, reloaded.pflegegradStatus)
        assertEquals("Unterstützung bei der Körperpflege", reloaded.einschraenkungenDetails)
        assertEquals(PflegeVersorgungsart.AMBULANT_UND_STATIONAER, reloaded.versorgungsart)
        assertEquals("1350.50".toBigDecimal(), reloaded.gewuenschteMonatsrente)
        assertEquals("45.00".toBigDecimal(), reloaded.gewuenschterTagessatz)
    }
}
