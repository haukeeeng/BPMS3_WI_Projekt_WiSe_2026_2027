package de.thkoeln.bpalab.kundendatensystem.versicherung.domain

import de.thkoeln.bpalab.kundendatensystem.versicherung.model.KfzStellplatz
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.KfzTarifvariante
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
import java.time.LocalDate

@Entity
class KfzVersicherungDetails {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    var id: Long? = null

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "fahrzeug_fin", nullable = false)
    var fahrzeug: Fahrzeug? = null

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "vertrag_id", nullable = true)
    var vertrag: Vertrag? = null

    @Enumerated(EnumType.STRING)
    @Column
    var tarifvariante: KfzTarifvariante? = null

    @Column(length = 30)
    var kennzeichen: String? = null

    @Column(length = 20)
    var hsn: String? = null

    @Column(length = 20)
    var tsn: String? = null

    @Column
    var jahreskilometer: Int? = null

    @Enumerated(EnumType.STRING)
    @Column
    var stellplatz: KfzStellplatz? = null

    @Column(name = "juengster_fahrer_date")
    var juengsterFahrer_Date: LocalDate? = null

    @Column(length = 20)
    var sfKlasseHaftpflicht: String? = null

    @Column(length = 20)
    var sfKlasseVollkasko: String? = null
}