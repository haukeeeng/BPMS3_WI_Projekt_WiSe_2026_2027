package de.thkoeln.bpalab.kundendatensystem.versicherung.domain

import de.thkoeln.bpalab.kundendatensystem.versicherung.model.PflegeVersorgungsart
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.PflegegradStatus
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
class PflegezusatzDetails {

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
    @Enumerated(EnumType.STRING)
    var pflegegradStatus: PflegegradStatus? = null

    @Column
    var einschraenkungenAlltag: Boolean? = null

    @Column(length = 1000)
    var einschraenkungenDetails: String? = null

    @Column
    var schwerbehindertenausweis: Boolean? = null

    @Column
    var fruehererAntragAbgelehnt: Boolean? = null

    @Column
    var vorversicherungPflegeVorhanden: Boolean? = null

    @Column
    @Enumerated(EnumType.STRING)
    var versorgungsart: PflegeVersorgungsart? = null

    @Column(precision = 12, scale = 2)
    var gewuenschteMonatsrente: BigDecimal? = null

    @Column(precision = 12, scale = 2)
    var gewuenschterTagessatz: BigDecimal? = null

    @Column
    var dynamikAktiv: Boolean? = null

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "vertrag_id", unique = true)
    var vertrag: Vertrag? = null
}
