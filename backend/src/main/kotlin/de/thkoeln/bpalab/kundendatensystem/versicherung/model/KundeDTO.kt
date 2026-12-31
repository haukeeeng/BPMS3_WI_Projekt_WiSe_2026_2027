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

    @Size(max = 255)
    var strasse: String? = null

    @Size(max = 50)
    var hausnummer: String? = null

    @Size(max = 15)
    var plz: String? = null

    @Size(max = 255)
    var ort: String? = null

    var loeschvermerk: Boolean? = false

    var bonitaetsScore: Int? = null

    @Size(max = 255)
    var berufsgruppe: String? = null

    @Size(max = 34)
    var iban: String? = null

    @Email(message = "Must be a valid email")
    var email: String? = null

    @Size(max = 40)
    var telefonnummer: String? = null

    @NotNull
    var vertriebsmitarbeiter: Long? = null

    var vertriebsmitarbeiterName: String? = null

    var vertraege: List<Long>? = null

    var vertraegeNamen: List<VertragDTO>? = null
}
