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

@Entity
class ZahnzusatzDetails {

    @Id
    @Column(nullable = false, updatable = false)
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
    var fehlendeZaehneAnzahl: Int? = null

    @Column
    var vorhandenerZahnersatzAnzahl: Int? = null

    @Column
    var zahnersatzErneuerungsbeduerftig: Boolean? = null

    @Column
    var angerateneBehandlungen: Boolean? = null

    @Column(length = 2000)
    var angerateneBehandlungenDetails: String? = null

    @Column
    var zahnfehlstellungenVorhanden: Boolean? = null

    @Column
    var kieferorthopaedieGeplant: Boolean? = null

    @Column
    var laufendeBehandlung: Boolean? = null

    @Column(length = 3)
    var gewuenschterErstattungssatzProzent: String? = null

    @Column
    var knirscherschieneVerordnet: Boolean? = null

    @Column
    var parodontoseBehandlung: Boolean? = null

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "vertrag_id", unique = true)
    var vertrag: Vertrag? = null
}
