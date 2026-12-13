package de.thkoeln.bpalab.kundendatensystem.versicherung.model

import java.math.BigDecimal

class HausratDetailsDTO {

    var id: Long? = null

    var wohnflaecheQm: Int? = null

    var gebaeudeart: Gebaeudeart? = null

    var bauartklasse: Bauartklasse? = null

    var wohnungslage: Wohnungslage? = null

    var sicherheitsstandard: Sicherheitsstandard? = null

    var vorschadenAnzahl: Int? = null

    var vorschadenArt: String? = null

    var fahrraddiebstahlAktiv: Boolean? = null

    var fahrraddiebstahlSumme: BigDecimal? = null

    var elementarschaedenAktiv: Boolean? = null

    var glasbruchAktiv: Boolean? = null

    var vertragId: Long? = null
}
