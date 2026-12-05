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
class Versicherungssparte {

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
    var name: String? = null

    @Column
    var genehmigungspflichtig: Boolean? = null

    @Column
    var gesundheitspruefungErforderlich: Boolean? = null

    /*
    @OneToMany(mappedBy = "vertragssparte")
    var vertraege = mutableSetOf<Vertrag>()

     */

    @OneToOne(
        mappedBy = "vertragssparte",
        fetch = FetchType.LAZY
    )
    var verantwortlich: Mitarbeiter? = null

}
