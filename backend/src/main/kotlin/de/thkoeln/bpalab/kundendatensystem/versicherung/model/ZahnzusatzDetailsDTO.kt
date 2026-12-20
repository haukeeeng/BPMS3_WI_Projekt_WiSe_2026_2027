package de.thkoeln.bpalab.kundendatensystem.versicherung.model

import jakarta.validation.constraints.Max
import jakarta.validation.constraints.Min
import jakarta.validation.constraints.Pattern
import jakarta.validation.constraints.Size

class ZahnzusatzDetailsDTO {

    var id: Long? = null

    @field:Min(0)
    var fehlendeZaehneAnzahl: Int? = null

    @field:Min(0)
    var vorhandenerZahnersatzAnzahl: Int? = null

    var zahnersatzErneuerungsbeduerftig: Boolean? = null

    var angerateneBehandlungen: Boolean? = null

    @field:Size(max = 2000)
    var angerateneBehandlungenDetails: String? = null

    var zahnfehlstellungenVorhanden: Boolean? = null

    var kieferorthopaedieGeplant: Boolean? = null

    var laufendeBehandlung: Boolean? = null

    @field:Pattern(regexp = "70|80|90|100")
    var gewuenschterErstattungssatzProzent: String? = null

    var knirscherschieneVerordnet: Boolean? = null

    var parodontoseBehandlung: Boolean? = null

    var vertragId: Long? = null
}
