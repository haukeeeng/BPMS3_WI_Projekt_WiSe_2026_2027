package de.thkoeln.bpalab.kundendatensystem.versicherung.domain

import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.FetchType
import jakarta.persistence.GeneratedValue
import jakarta.persistence.GenerationType
import jakarta.persistence.Id
import jakarta.persistence.JoinColumn
import jakarta.persistence.ManyToOne
import jakarta.persistence.OneToMany
import jakarta.persistence.SequenceGenerator


@Entity
class Kunde : Person() {

    @Id
    @Column(
        nullable = false,
        updatable = false
    )
    var kundennummer: String? = null

    @Column
    var geburtsdatum: String? = null

    @Column
    var anschrift: String? = null

    @Column
    var loeschvermerk: Boolean? = null

    @Column
    var strasse: String? = null

    @Column
    var hausnummer: String? = null

    @Column(length = 15)
    var plz: String? = null

    @Column
    var ort: String? = null

    @Column
    var bonitaetsScore: Int? = null

    @Column
    var berufsgruppe: String? = null

    @Column(length = 40)
    var telefonnummer: String? = null

    @Column(length = 34)
    var iban: String? = null

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(
        name = "vertriebsmitarbeiter_id",
        nullable = false
    )
    var vertriebsmitarbeiter: Mitarbeiter? = null

    @OneToMany(mappedBy = "kundennummer", fetch = FetchType.EAGER)
    var vertraege = mutableSetOf<Vertrag>()

}
