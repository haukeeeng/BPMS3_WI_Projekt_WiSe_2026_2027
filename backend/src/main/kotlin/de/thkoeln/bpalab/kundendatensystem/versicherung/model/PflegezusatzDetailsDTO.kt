package de.thkoeln.bpalab.kundendatensystem.versicherung.model

import jakarta.validation.constraints.DecimalMin
import jakarta.validation.constraints.Size
import java.math.BigDecimal

class PflegezusatzDetailsDTO {

    var id: Long? = null

    var pflegegradStatus: PflegegradStatus? = null

    var einschraenkungenAlltag: Boolean? = null

    @Size(max = 1000)
    var einschraenkungenDetails: String? = null

    var schwerbehindertenausweis: Boolean? = null

    var fruehererAntragAbgelehnt: Boolean? = null

    var vorversicherungPflegeVorhanden: Boolean? = null

    var versorgungsart: PflegeVersorgungsart? = null

    @DecimalMin("0.0")
    var gewuenschteMonatsrente: BigDecimal? = null

    @DecimalMin("0.0")
    var gewuenschterTagessatz: BigDecimal? = null

    var dynamikAktiv: Boolean? = null

    var vertragId: Long? = null
}
