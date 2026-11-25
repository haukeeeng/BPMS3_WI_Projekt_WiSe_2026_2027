package de.thkoeln.bpalab.kundendatensystem.versicherung.rest

import de.thkoeln.bpalab.kundendatensystem.versicherung.model.VersicherungssparteDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.VersicherungssparteService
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
    value = ["/api/versicherungsspartes"],
    produces = [MediaType.APPLICATION_JSON_VALUE]
)
class VersicherungssparteResource(
    private val versicherungssparteService: VersicherungssparteService
) {

    @GetMapping
    fun getAllVersicherungsspartes(): ResponseEntity<List<VersicherungssparteDTO>> =
            ResponseEntity.ok(versicherungssparteService.findAll())

    @GetMapping("/{id}")
    fun getVersicherungssparte(@PathVariable(name = "id") id: Long):
            ResponseEntity<VersicherungssparteDTO> =
            ResponseEntity.ok(versicherungssparteService.get(id))

    @PostMapping
    fun createVersicherungssparte(@RequestBody @Valid
            versicherungssparteDTO: VersicherungssparteDTO): ResponseEntity<Long> {
        val createdId = versicherungssparteService.create(versicherungssparteDTO)
        return ResponseEntity(createdId, HttpStatus.CREATED)
    }

    @PutMapping("/{id}")
    fun updateVersicherungssparte(@PathVariable(name = "id") id: Long, @RequestBody @Valid
            versicherungssparteDTO: VersicherungssparteDTO): ResponseEntity<Long> {
        versicherungssparteService.update(id, versicherungssparteDTO)
        return ResponseEntity.ok(id)
    }

    @DeleteMapping("/{id}")
    fun deleteVersicherungssparte(@PathVariable(name = "id") id: Long): ResponseEntity<Void> {
        versicherungssparteService.delete(id)
        return ResponseEntity.noContent().build()
    }

}
