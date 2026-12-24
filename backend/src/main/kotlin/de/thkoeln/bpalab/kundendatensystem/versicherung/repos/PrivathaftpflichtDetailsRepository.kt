package de.thkoeln.bpalab.kundendatensystem.versicherung.repos

import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.PrivathaftpflichtDetails
import org.springframework.data.jpa.repository.JpaRepository

interface PrivathaftpflichtDetailsRepository : JpaRepository<PrivathaftpflichtDetails, Long> {
    fun findByVertragId(vertragId: Long): PrivathaftpflichtDetails?
}
