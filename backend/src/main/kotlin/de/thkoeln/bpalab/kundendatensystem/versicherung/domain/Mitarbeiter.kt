package de.thkoeln.bpalab.kundendatensystem.versicherung.domain

import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.FetchType
import jakarta.persistence.GeneratedValue
import jakarta.persistence.GenerationType
import jakarta.persistence.Id
import jakarta.persistence.JoinColumn
import jakarta.persistence.OneToMany
import jakarta.persistence.OneToOne
import jakarta.persistence.SequenceGenerator


@Entity
class Mitarbeiter : Person() {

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

    @OneToMany(mappedBy = "vertriebsmitarbeiter")
    var kundennummer = mutableSetOf<Kunde>()

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(
            name = "vertragssparte_id",
            unique = true
        )
        var vertragssparte: Versicherungssparte? = null

}
