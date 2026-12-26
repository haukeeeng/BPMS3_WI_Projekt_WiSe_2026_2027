package de.thkoeln.bpalab.kundendatensystem.versicherung.domain

import de.thkoeln.bpalab.kundendatensystem.versicherung.model.KfzAntriebsart
import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.EnumType
import jakarta.persistence.Enumerated
import jakarta.persistence.Id
import java.math.BigDecimal
import java.time.LocalDate

@Entity
class Fahrzeug {

    @Id
    @Column(nullable = false, updatable = false, length = 50)
    var fin: String? = null

    @Column(nullable = false, precision = 10, scale = 2)
    var basisJahrespreis: BigDecimal? = null

    @Column
    var marke: String? = null

    @Column
    var modell: String? = null

    @Enumerated(EnumType.STRING)
    @Column
    var antriebsart: KfzAntriebsart? = null

    @Column
    var leistungKw: Int? = null

    @Column(precision = 12, scale = 2)
    var fahrzeugwert: BigDecimal? = null

    @Column
    var erstzulassung: LocalDate? = null

    @Column(length = 20)
    var hsn: String? = null

    @Column(length = 20)
    var tsn: String? = null
}