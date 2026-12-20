package de.thkoeln.bpalab.kundendatensystem.versicherung.model

import jakarta.validation.constraints.NotNull
import java.math.BigDecimal



class VertragDTO {

    var id: Long? = null

    var status: VertragsStatus? = null

    var zahlungsweise: Zahlungsweise? = null

    @NotNull
    var kundennummer: String? = null

    var berechneteJahrespraemie: BigDecimal? = null

    var hausratDetailsId: Long? = null

    var privathaftpflichtDetailsId: Long? = null

    var pflegezusatzDetailsId: Long? = null

    var zahnzusatzDetailsId: Long? = null

    var tarifID: Long? = null

    var tarifName: String? = null

    var versicherungssparteName: String? = null

    var versicherungssparteGenehmigungPflicht: Boolean? = false

    var gesundheitspruefungserforderlich: Boolean? = false
}
