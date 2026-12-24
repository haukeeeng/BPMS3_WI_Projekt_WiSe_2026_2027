package de.thkoeln.bpalab.kundendatensystem.versicherung.model

import jakarta.validation.constraints.Size
import java.math.BigDecimal

class TarifDTO {

    var id: Long? = null

    @Size(max = 255)
    var tarifName: String? = null

    @Size(max = 255)
    var tarifvariante: String? = null

    var grundpraemieMonatlich: BigDecimal? = null

    var basisJahrespraemie: BigDecimal? = null

    var deckungssumme: BigDecimal? = null

    @Size(max = 1000)
    var beschreibung: String? = null

    var versicherungssparteId: Long? = null
}