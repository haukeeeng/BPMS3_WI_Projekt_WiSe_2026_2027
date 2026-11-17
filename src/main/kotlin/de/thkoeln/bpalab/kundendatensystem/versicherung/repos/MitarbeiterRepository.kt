package de.thkoeln.bpalab.kundendatensystem.versicherung.repos

import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Mitarbeiter
import org.springframework.data.jpa.repository.JpaRepository


interface MitarbeiterRepository : JpaRepository<Mitarbeiter, Long> {

    fun findFirstByVertragssparteId(id: Long): Mitarbeiter?

    fun existsByVertragssparteId(id: Long?): Boolean

}
