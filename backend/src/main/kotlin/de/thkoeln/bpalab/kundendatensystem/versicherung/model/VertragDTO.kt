package de.thkoeln.bpalab.kundendatensystem.versicherung.model

import jakarta.validation.constraints.NotNull


class VertragDTO {

    var id: Long? = null

    var status: VertragsStatus? = null

    @NotNull
    var kundennummer: String? = null

    @NotNull
    var vertragssparte: Long? = null

    var versicherungssparteName: String? = null

    var versicherungssparteGenehmigungPflicht: Boolean? = false
}
