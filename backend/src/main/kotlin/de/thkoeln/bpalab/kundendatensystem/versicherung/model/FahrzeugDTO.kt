package de.thkoeln.bpalab.kundendatensystem.versicherung.model

import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.Size
import java.math.BigDecimal
import java.time.LocalDate

class FahrzeugDTO(
    @field:NotBlank
    @field:Size(max = 50)
    var fin: String? = null
) {
    @NotNull
    var basisJahrespreis: BigDecimal? = null

    @Size(max = 255)
    var marke: String? = null

    @Size(max = 255)
    var modell: String? = null

    var antriebsart: KfzAntriebsart? = null

    var leistungKw: Int? = null

    var fahrzeugwert: BigDecimal? = null

    var erstzulassung: LocalDate? = null

    @Size(max = 20)
    var hsn: String? = null

    @Size(max = 20)
    var tsn: String? = null
}