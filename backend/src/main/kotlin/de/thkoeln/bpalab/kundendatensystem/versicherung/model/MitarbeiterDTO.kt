package de.thkoeln.bpalab.kundendatensystem.versicherung.model

import jakarta.validation.constraints.Email
import jakarta.validation.constraints.Size


class MitarbeiterDTO {

    var id: Long? = null

    @Size(max = 255)
    var vorname: String? = null

    @Size(max = 255)
    var nachname: String? = null

    @Email(message = "Must be a valid email")
    var email: String? = null

    @MitarbeiterVertragssparteUnique
    var vertragssparte: Long? = null

}
