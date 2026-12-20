package de.thkoeln.bpalab.kundendatensystem.versicherung.domain

import de.thkoeln.bpalab.kundendatensystem.versicherung.model.VertragsStatus
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.Zahlungsweise
import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.EnumType
import jakarta.persistence.Enumerated
import jakarta.persistence.FetchType
import jakarta.persistence.GeneratedValue
import jakarta.persistence.GenerationType
import jakarta.persistence.Id
import jakarta.persistence.JoinColumn
import jakarta.persistence.ManyToOne
import jakarta.persistence.OneToOne
import jakarta.persistence.SequenceGenerator
import java.math.BigDecimal


@Entity
class Vertrag {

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
    var status: VertragsStatus? = null

    @Column
    var berechneteJahrespraemie: BigDecimal? = null

    @Column
    @Enumerated(EnumType.STRING)
    var zahlungsweise: Zahlungsweise? = null

    @Column(name = "process_instance_key")
    var processInstanceKey: Long? = null

    @Column
    var schufaBonitaetsScore: Int? = null

    @Column
    var schufaDokumentName: String? = null

    @Column
    var schufaAusstellungsdatum: String? = null

    @Column
    var schufaNegativmerkmale: String? = null

    @Column(length = 1000)
    var schufaKorrekturHinweis: String? = null

    @Column(length = 1000)
    var bonitaetAbweichungHinweis: String? = null

    @Column(length = 1000)
    var ablehnungsgrund: String? = null

    @Column(length = 1000)
    var pruefnotiz: String? = null

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
        name = "kundennummer_id",
        nullable = false
    )
    var kundennummer: Kunde? = null

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(
        name = "tarif_id"
    )
    var tarif: Tarif? = null

    @OneToOne(mappedBy = "vertrag", fetch = FetchType.LAZY)
    var pflegezusatzDetails: PflegezusatzDetails? = null

    @OneToOne(mappedBy = "vertrag", fetch = FetchType.LAZY)
    var zahnzusatzDetails: ZahnzusatzDetails? = null

    /*
   @ManyToOne(fetch = FetchType.EAGER)
   @JoinColumn(
       name = "vertragssparte_id",
       nullable = false
   )
   var vertragssparte: Versicherungssparte? = null
   */
}

