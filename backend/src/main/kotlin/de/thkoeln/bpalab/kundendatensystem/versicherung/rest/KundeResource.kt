package de.thkoeln.bpalab.kundendatensystem.versicherung.rest

import de.thkoeln.bpalab.kundendatensystem.versicherung.model.KundeDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.KundeService
import jakarta.validation.Valid
import java.lang.Void
import org.springframework.http.HttpStatus
import org.springframework.http.MediaType
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController


@RestController
@RequestMapping(
    value = ["/api/kundes"],
    produces = [MediaType.APPLICATION_JSON_VALUE]
)
class KundeResource(
    private val kundeService: KundeService
) {

    @GetMapping
    fun getAllKundes(): ResponseEntity<List<KundeDTO>> = ResponseEntity.ok(kundeService.findAll())

    @GetMapping("/{kundennummer}")
    fun getKunde(@PathVariable(name = "kundennummer") kundennummer: String): ResponseEntity<KundeDTO>
            = ResponseEntity.ok(kundeService.get(kundennummer))

    @PostMapping
    fun createKunde(@RequestBody @Valid kundeDTO: KundeDTO): ResponseEntity<String> {
        val createdKundennummer = kundeService.create(kundeDTO)
        return ResponseEntity(createdKundennummer, HttpStatus.CREATED)
    }

    @PutMapping("/{kundennummer}")
    fun updateKunde(@PathVariable(name = "kundennummer") kundennummer: String, @RequestBody @Valid
            kundeDTO: KundeDTO): ResponseEntity<String> {
        kundeService.update(kundennummer, kundeDTO)
        return ResponseEntity.ok(kundennummer)
    }

    @DeleteMapping("/{kundennummer}")
    fun deleteKunde(@PathVariable(name = "kundennummer") kundennummer: String): ResponseEntity<Void> {
        kundeService.delete(kundennummer)
        return ResponseEntity.noContent().build()
    }

}
