package de.thkoeln.bpalab.kundendatensystem.versicherung.model

import jakarta.validation.constraints.Size
import java.math.BigDecimal

class GesundheitsdatenDTO {

    var id: Long? = null

    var koerpergroesseCm: Int? = null

    var gewichtKg: Double? = null

    var raucher: Boolean? = null

    var vorerkrankungen: Boolean? = null

    @Size(max = 1000)
    var vorerkrankungenDetails: String? = null

    var vorerkrankungenListe: List<String>? = null

    var geplanteEingriffe: Boolean? = null

    var risikozuschlagProzent: BigDecimal? = null

    var vertragId: Long? = null
}