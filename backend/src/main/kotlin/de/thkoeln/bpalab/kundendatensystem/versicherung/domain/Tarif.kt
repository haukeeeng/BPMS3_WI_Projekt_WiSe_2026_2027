package de.thkoeln.bpalab.kundendatensystem.versicherung.domain

import com.google.type.Decimal
import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.FetchType
import jakarta.persistence.GeneratedValue
import jakarta.persistence.GenerationType
import jakarta.persistence.Id
import jakarta.persistence.JoinColumn
import jakarta.persistence.OneToMany
import jakarta.persistence.OneToOne
import jakarta.persistence.ManyToOne
import jakarta.persistence.SequenceGenerator
import java.math.BigDecimal


    @Entity

class Tarif {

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
    var tarifName: String? = null

    @Column
    var tarifvariante: String? = null

    @Column(precision = 12, scale = 2)
    var grundpraemieMonatlich: BigDecimal? = null

    @Column(precision = 14, scale = 2)
    var deckungssumme: Decimal? = null

    @Column(length = 1000)
    var beschreibung: String? = null

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "versicherungssparte_id")
    var versicherungssparte: Versicherungssparte? = null

}