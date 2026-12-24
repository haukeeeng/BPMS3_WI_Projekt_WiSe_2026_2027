package de.thkoeln.bpalab.kundendatensystem.versicherung.repos

import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.HausratDetails
import org.springframework.data.jpa.repository.JpaRepository

interface HausratDetailsRepository : JpaRepository<HausratDetails, Long> {
    fun findByVertragId(vertragId: Long): HausratDetails?
}
