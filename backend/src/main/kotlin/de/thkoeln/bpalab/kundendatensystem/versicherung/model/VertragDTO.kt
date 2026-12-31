package de.thkoeln.bpalab.kundendatensystem.versicherung.model

import jakarta.validation.constraints.NotNull
import java.math.BigDecimal


class VertragDTO {

    var id: Long? = null

    var status: VertragsStatus? = null

    var zahlungsweise: Zahlungsweise? = null

    var versicherungsbeginn: String? = null

    var selbstbeteiligung: BigDecimal? = null

    @NotNull
    var kundennummer: String? = null

    var berechneteJahrespraemie: BigDecimal? = null

    var basisJahrespraemie: BigDecimal? = null

    var dmnZuschlagJahrEuro: BigDecimal? = null

    var monatsbeitrag: BigDecimal? = null

    var sparteKey: String? = null

    var treuerabattAngewendet: Boolean = false

    var aktiviertAmEpochMs: Long? = null

    var kuendigungsgrund: String? = null

    var pflegezusatzDetailsId: Long? = null

    var zahnzusatzDetailsId: Long? = null

    var hausratDetailsId: Long? = null

    var privathaftpflichtDetailsId: Long? = null

    var kfzVersicherungDetailsId: Long? = null

    var gesundheitsdatenId: Long? = null

    var tarifID: Long? = null

    var tarifName: String? = null

    var versicherungssparteName: String? = null

    var versicherungssparteGenehmigungPflicht: Boolean? = false

    var gesundheitspruefungserforderlich: Boolean? = false

    var processInstanceKey: Long? = null

    var tarifvariante: String? = null

    var grundpraemieMonatlich: BigDecimal? = null

    var deckungssumme: BigDecimal? = null

    var schufaBonitaetsScore: Int? = null

    var schufaDokumentName: String? = null

    var schufaAusstellungsdatum: String? = null

    var schufaNegativmerkmale: String? = null

    var schufaKorrekturHinweis: String? = null

    var bonitaetAbweichungHinweis: String? = null

    var ablehnungsgrund: String? = null

    var pruefnotiz: String? = null

    var kundeVorname: String? = null

    var kundeNachname: String? = null

    var kundeEmail: String? = null

    var kundeAnschrift: String? = null
}
