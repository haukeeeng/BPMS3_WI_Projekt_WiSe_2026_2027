package de.thkoeln.bpalab.kundendatensystem.versicherung.rest

import de.thkoeln.bpalab.kundendatensystem.versicherung.model.VertragDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.VertragService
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
    value = ["/api/vertrags"],
    produces = [MediaType.APPLICATION_JSON_VALUE]
)
class VertragResource(
    private val vertragService: VertragService
) {

    @GetMapping
    fun getAllVertrags(): ResponseEntity<List<VertragDTO>> =
            ResponseEntity.ok(vertragService.findAll())

    @GetMapping("/{id}")
    fun getVertrag(@PathVariable(name = "id") id: Long): ResponseEntity<VertragDTO> =
            ResponseEntity.ok(vertragService.get(id))

    @PostMapping
    fun createVertrag(@RequestBody @Valid vertragDTO: VertragDTO): ResponseEntity<Long> {
        val createdId = vertragService.create(vertragDTO)
        return ResponseEntity(createdId, HttpStatus.CREATED)
    }

    @PutMapping("/{id}")
    fun updateVertrag(@PathVariable(name = "id") id: Long, @RequestBody @Valid
            vertragDTO: VertragDTO): ResponseEntity<Long> {
        vertragService.update(id, vertragDTO)
        return ResponseEntity.ok(id)
    }

    @DeleteMapping("/{id}")
    fun deleteVertrag(@PathVariable(name = "id") id: Long): ResponseEntity<Void> {
        vertragService.delete(id)
        return ResponseEntity.noContent().build()
    }

}
