package de.thkoeln.bpalab.kundendatensystem.versicherung.repos

import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Fahrzeug
import org.springframework.data.jpa.repository.JpaRepository

interface FahrzeugRepository : JpaRepository<Fahrzeug, String> {

    fun findByFin(fin: String): Fahrzeug?
}