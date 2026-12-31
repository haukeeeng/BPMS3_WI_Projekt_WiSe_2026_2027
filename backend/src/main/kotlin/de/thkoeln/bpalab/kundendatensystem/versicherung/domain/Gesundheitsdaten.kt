package de.thkoeln.bpalab.kundendatensystem.versicherung.domain

import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.FetchType
import jakarta.persistence.GeneratedValue
import jakarta.persistence.GenerationType
import jakarta.persistence.Id
import jakarta.persistence.JoinColumn
import jakarta.persistence.OneToOne
import jakarta.persistence.SequenceGenerator
import java.math.BigDecimal

@Entity
class Gesundheitsdaten {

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
    var koerpergroesseCm: Int? = null

    @Column
    var gewichtKg: Double? = null

    @Column
    var raucher: Boolean? = null

    @Column
    var vorerkrankungen: Boolean? = null

    @Column(length = 1000)
    var vorerkrankungenDetails: String? = null

    @Column(length = 4000)
    var vorerkrankungenListeJson: String? = null

    @Column
    var geplanteEingriffe: Boolean? = null

    @Column(precision = 6, scale = 2)
    var risikozuschlagProzent: BigDecimal? = null

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(
        name = "vertrag_id",
        unique = true
    )
    var vertrag: Vertrag? = null
}