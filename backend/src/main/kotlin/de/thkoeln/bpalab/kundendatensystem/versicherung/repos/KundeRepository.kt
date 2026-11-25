package de.thkoeln.bpalab.kundendatensystem.versicherung.repos

import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Kunde
import org.springframework.data.jpa.repository.JpaRepository


interface KundeRepository : JpaRepository<Kunde, String> {

    fun findFirstByVertriebsmitarbeiterId(id: Long): Kunde?

    fun findAllByVertraegeId(id: Long): List<Kunde>

    fun findByNachnameAndVornameAndGeburtsdatum(nachname: String,
                                                   vorname: String,
                                                   geburtsdatum: String): Kunde?
}
