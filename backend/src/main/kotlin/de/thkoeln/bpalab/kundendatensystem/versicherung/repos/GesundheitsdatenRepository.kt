package de.thkoeln.bpalab.kundendatensystem.versicherung.repos

import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Gesundheitsdaten
import org.springframework.data.jpa.repository.JpaRepository

interface GesundheitsdatenRepository : JpaRepository<Gesundheitsdaten, Long> {
    fun findByVertragId(vertragId: Long): Gesundheitsdaten?
}