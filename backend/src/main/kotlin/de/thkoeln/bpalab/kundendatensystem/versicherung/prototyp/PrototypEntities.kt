package de.thkoeln.bpalab.kundendatensystem.versicherung.prototyp

import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.GeneratedValue
import jakarta.persistence.GenerationType
import jakarta.persistence.Id
import jakarta.persistence.SequenceGenerator
import org.springframework.data.jpa.repository.JpaRepository
import java.math.BigDecimal

@Entity
class PrototypTarifKatalog {
    @Id
    @Column(nullable = false, updatable = false)
    @SequenceGenerator(
        name = "prototyp_seq",
        sequenceName = "prototyp_seq",
        allocationSize = 1,
        initialValue = 50000
    )
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "prototyp_seq")
    var id: Long? = null

    @Column(nullable = false)
    var sparteKey: String = ""

    @Column(nullable = false)
    var sparteLabel: String = ""

    @Column(nullable = false)
    var kategorie: String = ""

    @Column(nullable = false)
    var tarifCode: String = ""

    @Column(nullable = false)
    var tarifName: String = ""

    @Column(nullable = false)
    var tarifvariante: String = ""

    @Column(precision = 12, scale = 2, nullable = false)
    var basisJahrespraemie: BigDecimal = BigDecimal.ZERO

    @Column(precision = 14, scale = 2, nullable = false)
    var deckungssumme: BigDecimal = BigDecimal.ZERO

    @Column(length = 1000)
    var beschreibung: String? = null

    @Column(length = 1000)
    var highlights: String? = null
}

@Entity
class PrototypFahrzeug {
    @Id
    @Column(length = 50, nullable = false, updatable = false)
    var fin: String = ""

    @Column
    var hsn: String? = null

    @Column
    var tsn: String? = null

    @Column
    var marke: String? = null

    @Column
    var modell: String? = null

    @Column
    var antriebsart: String? = null

    @Column
    var leistungKw: Int? = null

    @Column(precision = 12, scale = 2)
    var fahrzeugwert: BigDecimal? = null

    @Column
    var erstzulassung: String? = null

    @Column(precision = 10, scale = 2, nullable = false)
    var basisJahrespreis: BigDecimal = BigDecimal.ZERO
}

@Entity
class PrototypVertragDetails {
    @Id
    @Column(nullable = false, updatable = false)
    @SequenceGenerator(
        name = "prototyp_seq",
        sequenceName = "prototyp_seq",
        allocationSize = 1,
        initialValue = 50000
    )
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "prototyp_seq")
    var id: Long? = null

    @Column
    var vertragId: Long? = null

    @Column(unique = true)
    var processInstanceKey: Long? = null

    @Column
    var kundennummer: String? = null

    @Column
    var neukunde: Boolean? = null

    @Column
    var vorname: String? = null

    @Column
    var nachname: String? = null

    @Column
    var geburtsdatum: String? = null

    @Column
    var alterJahre: Int? = null

    @Column
    var email: String? = null

    @Column
    var telefonnummer: String? = null

    @Column
    var strasse: String? = null

    @Column
    var hausnummer: String? = null

    @Column(length = 15)
    var plz: String? = null

    @Column
    var ort: String? = null

    @Column
    var berufsgruppe: String? = null

    @Column(length = 40)
    var iban: String? = null

    @Column
    var sparte: String? = null

    @Column
    var sparteLabel: String? = null

    @Column
    var tarifKatalogId: Long? = null

    @Column
    var tarifName: String? = null

    @Column
    var tarifvariante: String? = null

    @Column
    var zahlungsweise: String? = null

    @Column(precision = 10, scale = 2)
    var selbstbeteiligung: BigDecimal? = null

    @Column
    var versicherungsbeginn: String? = null

    @Column(precision = 12, scale = 2)
    var basisJahrespraemie: BigDecimal? = null

    @Column(precision = 12, scale = 2)
    var dmnZuschlagJahrEuro: BigDecimal? = null

    @Column(precision = 12, scale = 2)
    var berechneteJahrespraemie: BigDecimal? = null

    @Column(precision = 12, scale = 2)
    var berechneteMonatspraemie: BigDecimal? = null

    @Column(precision = 14, scale = 2)
    var deckungssumme: BigDecimal? = null

    @Column
    var vertragsstatus: String? = null

    @Column
    var aktuellerBpmnSchritt: String? = null

    @Column
    var bonitaetsScore: Int? = null

    @Column
    var schufaDokumentName: String? = null

    @Column
    var schufaAusstellungsdatum: String? = null

    @Column(length = 1000)
    var schufaNegativmerkmale: String? = null

    @Column(length = 1000)
    var schufaKorrekturHinweis: String? = null

    @Column(length = 1000)
    var bonitaetAbweichungHinweis: String? = null

    @Column
    var manuellePruefungErforderlich: Boolean? = null

    @Column(length = 1500)
    var ablehnungsgrund: String? = null

    @Column(length = 1500)
    var pruefnotiz: String? = null

    @Column(length = 1000)
    var kuendigungsgrund: String? = null

    @Column(length = 10000)
    var fachdatenJson: String? = null

    @Column
    var createdAt: String? = null

    @Column
    var updatedAt: String? = null

    @Column
    var activatedAtEpochMs: Long? = null
}

@Entity
class PrototypMailLog {
    @Id
    @Column(nullable = false, updatable = false)
    @SequenceGenerator(
        name = "prototyp_seq",
        sequenceName = "prototyp_seq",
        allocationSize = 1,
        initialValue = 50000
    )
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "prototyp_seq")
    var id: Long? = null

    @Column
    var vertragId: Long? = null

    @Column
    var processInstanceKey: Long? = null

    @Column(nullable = false)
    var empfaengerEmail: String = ""

    @Column(nullable = false)
    var empfaengerName: String = ""

    @Column(nullable = false)
    var betreff: String = ""

    @Column(nullable = false)
    var kategorie: String = ""

    @Column(length = 8000, nullable = false)
    var inhaltText: String = ""

    @Column(nullable = false)
    var hatPdfAnhang: Boolean = false

    @Column(nullable = false)
    var smtpGesendet: Boolean = false

    @Column(nullable = false)
    var erstelltAm: String = ""

    @Column(nullable = false)
    var gelesen: Boolean = false
}

interface PrototypTarifKatalogRepository : JpaRepository<PrototypTarifKatalog, Long> {
    fun findAllBySparteKeyIgnoreCaseOrderByBasisJahrespraemieAsc(sparteKey: String): List<PrototypTarifKatalog>
    fun findFirstByTarifCode(tarifCode: String): PrototypTarifKatalog?
}

interface PrototypFahrzeugRepository : JpaRepository<PrototypFahrzeug, String>

interface PrototypVertragDetailsRepository : JpaRepository<PrototypVertragDetails, Long> {
    fun findByProcessInstanceKey(processInstanceKey: Long): PrototypVertragDetails?
    fun findByVertragId(vertragId: Long): PrototypVertragDetails?
    fun findAllByOrderByIdDesc(): List<PrototypVertragDetails>
}

interface PrototypMailLogRepository : JpaRepository<PrototypMailLog, Long> {
    fun findAllByOrderByIdDesc(): List<PrototypMailLog>
}
