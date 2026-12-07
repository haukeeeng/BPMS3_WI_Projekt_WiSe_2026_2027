package de.thkoeln.bpalab.kundendatensystem.versicherung.model

import jakarta.validation.constraints.Size


class VersicherungssparteDTO {

    var id: Long? = null

    @Size(max = 255)
    var name: String? = null

    var genehmigungspflichtig: Boolean? = null

    var verantwortlich: Long? = null

    var gesundheitspruefungErforderlich: Boolean? = null
}
