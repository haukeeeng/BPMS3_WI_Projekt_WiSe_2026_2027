package de.thkoeln.bpalab.kundendatensystem.versicherung.model

import java.math.BigDecimal

class PrivathaftpflichtDetailsDTO {

    var id: Long? = null

    var tarifart: PhvTarifart? = null

    var vorversicherungSchadenfrei: Boolean? = null

    var vorversicherungGekuendigt: Boolean? = null

    var vorschadenAnzahl: Int? = null

    var vorschadenHoehe: BigDecimal? = null

    var kleintiereVorhanden: Boolean? = null

    var ehrenamtAktiv: Boolean? = null

    var immobilienbesitz: Boolean? = null

    var vertragId: Long? = null
}
