package de.thkoeln.bpalab.kundendatensystem.versicherung.domain

import de.thkoeln.bpalab.kundendatensystem.versicherung.model.PhvTarifart
import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.EnumType
import jakarta.persistence.Enumerated
import jakarta.persistence.FetchType
import jakarta.persistence.GeneratedValue
import jakarta.persistence.GenerationType
import jakarta.persistence.Id
import jakarta.persistence.JoinColumn
import jakarta.persistence.OneToOne
import jakarta.persistence.SequenceGenerator
import java.math.BigDecimal

@Entity
class PrivathaftpflichtDetails {

    @Id
    @Column(
        nullable = false,
        updatable = false
    )
    @SequenceGenerator(
        name = "primary_sequence",
        sequenceName = "primary_sequence",
        allocationSize = 1,
        initialValue = 10000
    )
    @GeneratedValue(
        strategy = GenerationType.SEQUENCE,
        generator = "primary_sequence"
    )
    var id: Long? = null

    @Column
    @Enumerated(EnumType.STRING)
    var tarifart: PhvTarifart? = null

    @Column
    var vorversicherungSchadenfrei: Boolean? = null

    @Column
    var vorversicherungGekuendigt: Boolean? = null

    @Column
    var vorschadenAnzahl: Int? = null

    @Column(precision = 12, scale = 2)
    var vorschadenHoehe: BigDecimal? = null

    @Column
    var kleintiereVorhanden: Boolean? = null

    @Column
    var ehrenamtAktiv: Boolean? = null

    @Column
    var immobilienbesitz: Boolean? = null

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(
        name = "vertrag_id",
        nullable = true,
        unique = true
    )
    var vertrag: Vertrag? = null
}
