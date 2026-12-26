package de.thkoeln.bpalab.kundendatensystem.versicherung.repos

import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Vertrag
import org.springframework.data.jpa.repository.JpaRepository


interface VertragRepository : JpaRepository<Vertrag, Long> {

    fun findFirstByKundennummerKundennummer(kundennummer: String): Vertrag?

    fun findFirstByProcessInstanceKey(processInstanceKey: Long): Vertrag?

}
