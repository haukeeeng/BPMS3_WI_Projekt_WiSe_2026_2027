package de.thkoeln.bpalab.kundendatensystem.versicherung.rest

import de.thkoeln.bpalab.kundendatensystem.versicherung.model.MitarbeiterDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.MitarbeiterService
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
    value = ["/api/mitarbeiters"],
    produces = [MediaType.APPLICATION_JSON_VALUE]
)
class MitarbeiterResource(
    private val mitarbeiterService: MitarbeiterService
) {

    @GetMapping
    fun getAllMitarbeiters(): ResponseEntity<List<MitarbeiterDTO>> =
            ResponseEntity.ok(mitarbeiterService.findAll())

    @GetMapping("/{id}")
    fun getMitarbeiter(@PathVariable(name = "id") id: Long): ResponseEntity<MitarbeiterDTO> =
            ResponseEntity.ok(mitarbeiterService.get(id))

    @PostMapping
    fun createMitarbeiter(@RequestBody @Valid mitarbeiterDTO: MitarbeiterDTO):
            ResponseEntity<Long> {
        val createdId = mitarbeiterService.create(mitarbeiterDTO)
        return ResponseEntity(createdId, HttpStatus.CREATED)
    }

    @PutMapping("/{id}")
    fun updateMitarbeiter(@PathVariable(name = "id") id: Long, @RequestBody @Valid
            mitarbeiterDTO: MitarbeiterDTO): ResponseEntity<Long> {
        mitarbeiterService.update(id, mitarbeiterDTO)
        return ResponseEntity.ok(id)
    }

    @DeleteMapping("/{id}")
    fun deleteMitarbeiter(@PathVariable(name = "id") id: Long): ResponseEntity<Void> {
        mitarbeiterService.delete(id)
        return ResponseEntity.noContent().build()
    }

}
