package de.thkoeln.bpalab.kundendatensystem.versicherung.repos

import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.KfzVersicherungDetails
import org.springframework.data.jpa.repository.JpaRepository

interface KfzVersicherungDetailsRepository : JpaRepository<KfzVersicherungDetails, Long> {

    fun findByFahrzeugFin(fin: String): List<KfzVersicherungDetails>
}


