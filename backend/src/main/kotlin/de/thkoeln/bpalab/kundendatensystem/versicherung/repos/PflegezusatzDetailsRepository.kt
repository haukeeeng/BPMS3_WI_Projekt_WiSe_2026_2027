package de.thkoeln.bpalab.kundendatensystem.versicherung.repos

import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.PflegezusatzDetails
import org.springframework.data.jpa.repository.JpaRepository

interface PflegezusatzDetailsRepository : JpaRepository<PflegezusatzDetails, Long> {
    fun findByVertragId(vertragId: Long): PflegezusatzDetails?
}
