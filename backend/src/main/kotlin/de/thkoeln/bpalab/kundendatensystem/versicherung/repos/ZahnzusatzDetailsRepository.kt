package de.thkoeln.bpalab.kundendatensystem.versicherung.repos

import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.ZahnzusatzDetails
import org.springframework.data.jpa.repository.JpaRepository

interface ZahnzusatzDetailsRepository : JpaRepository<ZahnzusatzDetails, Long> {
    fun findByVertragId(vertragId: Long): ZahnzusatzDetails?
}
