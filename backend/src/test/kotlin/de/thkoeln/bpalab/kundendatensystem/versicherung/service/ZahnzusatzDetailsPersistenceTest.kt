package de.thkoeln.bpalab.kundendatensystem.versicherung.service

import de.thkoeln.bpalab.kundendatensystem.versicherung.model.ZahnzusatzDetailsDTO
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest
import org.springframework.context.annotation.Import

@DataJpaTest
@Import(ZahnzusatzDetailsService::class)
class ZahnzusatzDetailsPersistenceTest {

    @Autowired
    private lateinit var zahnzusatzDetailsService: ZahnzusatzDetailsService

    @Test
    fun `persists and reloads Zahnzusatz details`() {
        val dto = ZahnzusatzDetailsDTO().apply {
            fehlendeZaehneAnzahl = 2
            vorhandenerZahnersatzAnzahl = 1
            zahnersatzErneuerungsbeduerftig = true
            angerateneBehandlungen = true
            angerateneBehandlungenDetails = "Krone erneuern"
            zahnfehlstellungenVorhanden = false
            kieferorthopaedieGeplant = false
            laufendeBehandlung = true
            gewuenschterErstattungssatzProzent = "90"
            knirscherschieneVerordnet = false
            parodontoseBehandlung = true
        }

        val id = zahnzusatzDetailsService.create(dto)
        val reloaded = zahnzusatzDetailsService.`get`(id)

        assertEquals(2, reloaded.fehlendeZaehneAnzahl)
        assertEquals(1, reloaded.vorhandenerZahnersatzAnzahl)
        assertEquals(true, reloaded.zahnersatzErneuerungsbeduerftig)
        assertEquals("Krone erneuern", reloaded.angerateneBehandlungenDetails)
        assertEquals("90", reloaded.gewuenschterErstattungssatzProzent)
        assertEquals(true, reloaded.parodontoseBehandlung)
    }
}
