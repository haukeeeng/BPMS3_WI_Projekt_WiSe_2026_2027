package de.thkoeln.bpalab.kundendatensystem.versicherung.model

import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size
import java.time.LocalDate

class KfzVersicherungDetailsDTO(
    var id: Long? = null
) {
    @NotBlank
    @Size(max = 50)
    var fahrzeugFin: String? = null

    var tarifvariante: KfzTarifvariante? = null

    @Size(max = 30)
    var kennzeichen: String? = null

    @Size(max = 20)
    var hsn: String? = null

    @Size(max = 20)
    var tsn: String? = null

    var jahreskilometer: Int? = null

    var stellplatz: KfzStellplatz? = null

    var juengsterFahrer_Date: LocalDate? = null

    @Size(max = 20)
    var sfKlasseHaftpflicht: String? = null

    @Size(max = 20)
    var sfKlasseVollkasko: String? = null
}