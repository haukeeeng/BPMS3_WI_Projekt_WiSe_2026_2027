package de.thkoeln.bpalab.kundendatensystem.versicherung.repos

import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Versicherungssparte
import org.springframework.data.jpa.repository.JpaRepository


interface VersicherungssparteRepository : JpaRepository<Versicherungssparte, Long> {

    fun findFirstByVerantwortlichId(id: Long): Versicherungssparte?

    fun existsByVerantwortlichId(id: Long?): Boolean

}
