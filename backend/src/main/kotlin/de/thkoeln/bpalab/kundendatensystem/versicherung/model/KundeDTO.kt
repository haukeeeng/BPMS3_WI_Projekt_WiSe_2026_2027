package de.thkoeln.bpalab.kundendatensystem.versicherung.model

import jakarta.validation.constraints.Email
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.Size


class KundeDTO(var kundennummer: String? = null)
{
    @Size(max = 255)
    var vorname: String? = null

    @Size(max = 255)
    var nachname: String? = null

    var geburtsdatum: String? = null

    @Size(max = 255)
    var anschrift: String? = null

    var loeschvermerk: Boolean? = false

    @Email(message = "Must be a valid email")
    var email: String? = null

    @NotNull
    var vertriebsmitarbeiter: Long? = null

    var vertriebsmitarbeiterName: String? = null

    var vertraege: List<Long>? = null

    var vertraegeNamen: List<VertragDTO>? = null
}
