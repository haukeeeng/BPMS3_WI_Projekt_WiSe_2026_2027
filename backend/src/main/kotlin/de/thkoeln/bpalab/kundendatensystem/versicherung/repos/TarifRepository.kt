package de.thkoeln.bpalab.kundendatensystem.versicherung.repos

import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Tarif
import org.springframework.data.jpa.repository.JpaRepository

interface TarifRepository : JpaRepository<Tarif, Long> {
    fun findByVersicherungssparteId(versicherungssparteId: Long): List<Tarif>
}