package de.thkoeln.bpalab.kundendatensystem.versicherung.domain

import de.thkoeln.bpalab.kundendatensystem.versicherung.model.Bauartklasse
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.Gebaeudeart
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.Sicherheitsstandard
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.Wohnungslage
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
class HausratDetails {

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
    var wohnflaecheQm: Int? = null

    @Column
    @Enumerated(EnumType.STRING)
    var gebaeudeart: Gebaeudeart? = null

    @Column
    @Enumerated(EnumType.STRING)
    var bauartklasse: Bauartklasse? = null

    @Column
    @Enumerated(EnumType.STRING)
    var wohnungslage: Wohnungslage? = null

    @Column
    @Enumerated(EnumType.STRING)
    var sicherheitsstandard: Sicherheitsstandard? = null

    @Column
    var vorschadenAnzahl: Int? = null

    @Column
    var vorschadenArt: String? = null

    @Column
    var fahrraddiebstahlAktiv: Boolean? = null

    @Column(precision = 12, scale = 2)
    var fahrraddiebstahlSumme: BigDecimal? = null

    @Column
    var elementarschaedenAktiv: Boolean? = null

    @Column
    var glasbruchAktiv: Boolean? = null

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(
        name = "vertrag_id",
        nullable = true,
        unique = true
    )
    var vertrag: Vertrag? = null
}
