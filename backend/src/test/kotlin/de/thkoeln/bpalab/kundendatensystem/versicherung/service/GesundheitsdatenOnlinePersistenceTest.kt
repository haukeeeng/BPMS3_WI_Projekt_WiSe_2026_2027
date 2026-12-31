package de.thkoeln.bpalab.kundendatensystem.versicherung.service

import de.thkoeln.bpalab.kundendatensystem.versicherung.model.GesundheitsdatenDTO
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest
import org.springframework.context.annotation.Import

@DataJpaTest
@Import(GesundheitsdatenService::class)
class GesundheitsdatenOnlinePersistenceTest {

    @Autowired
    private lateinit var gesundheitsdatenService: GesundheitsdatenService

    @Test
    fun `persists planned procedures and the selected prior conditions without changing the boolean`() {
        val id = gesundheitsdatenService.create(
            GesundheitsdatenDTO().apply {
                koerpergroesseCm = 172
                gewichtKg = 68.5
                raucher = false
                vorerkrankungen = true
                vorerkrankungenDetails = "Details aus dem Antrag"
                vorerkrankungenListe = listOf("Asthma", "Migräne")
                geplanteEingriffe = true
            }
        )

        val reloaded = gesundheitsdatenService.get(id)
        assertEquals(true, reloaded.vorerkrankungen)
        assertEquals(listOf("Asthma", "Migräne"), reloaded.vorerkrankungenListe)
        assertEquals(true, reloaded.geplanteEingriffe)
        assertEquals("Details aus dem Antrag", reloaded.vorerkrankungenDetails)
    }

    @Test
    fun `older nullable health fields remain absent`() {
        val id = gesundheitsdatenService.create(
            GesundheitsdatenDTO().apply {
                vorerkrankungen = false
            }
        )

        val reloaded = gesundheitsdatenService.get(id)
        assertEquals(false, reloaded.vorerkrankungen)
        assertNull(reloaded.vorerkrankungenListe)
        assertNull(reloaded.geplanteEingriffe)
    }

    @Test
    fun `updates from older DTOs preserve newer nullable health fields`() {
        val id = gesundheitsdatenService.create(
            GesundheitsdatenDTO().apply {
                vorerkrankungenListe = listOf("Asthma")
                geplanteEingriffe = true
            }
        )

        gesundheitsdatenService.update(
            id,
            GesundheitsdatenDTO().apply {
                vorerkrankungen = true
            }
        )

        val reloaded = gesundheitsdatenService.get(id)
        assertEquals(listOf("Asthma"), reloaded.vorerkrankungenListe)
        assertEquals(true, reloaded.geplanteEingriffe)
    }
}
