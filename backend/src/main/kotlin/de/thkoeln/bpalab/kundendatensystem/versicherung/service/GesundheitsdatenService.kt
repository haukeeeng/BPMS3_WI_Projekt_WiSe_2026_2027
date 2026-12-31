package de.thkoeln.bpalab.kundendatensystem.versicherung.service

import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Gesundheitsdaten
import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Vertrag
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.GesundheitsdatenDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.GesundheitsdatenRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.VertragRepository
import tools.jackson.core.type.TypeReference
import tools.jackson.databind.json.JsonMapper
import org.springframework.data.domain.Sort
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.server.ResponseStatusException

@Service
@Transactional
class GesundheitsdatenService(
    private val gesundheitsdatenRepository: GesundheitsdatenRepository,
    private val vertragRepository: VertragRepository
) {
    private val jsonMapper = JsonMapper.builder().build()
    private val vorerkrankungenListeType = object : TypeReference<List<String>>() {}

    fun findAll(): List<GesundheitsdatenDTO> {
        val gesundheitsdatenList = gesundheitsdatenRepository.findAll(Sort.by("id"))
        return gesundheitsdatenList.map { gesundheitsdaten ->
            mapToDTO(gesundheitsdaten, GesundheitsdatenDTO())
        }
    }

    fun get(id: Long): GesundheitsdatenDTO {
        return gesundheitsdatenRepository.findById(id)
            .map { gesundheitsdaten -> mapToDTO(gesundheitsdaten, GesundheitsdatenDTO()) }
            .orElseThrow { ResponseStatusException(HttpStatus.NOT_FOUND) }
    }

    fun create(gesundheitsdatenDTO: GesundheitsdatenDTO): Long {
        val gesundheitsdaten = Gesundheitsdaten()
        mapToEntity(gesundheitsdatenDTO, gesundheitsdaten)
        return gesundheitsdatenRepository.save(gesundheitsdaten).id!!
    }

    fun update(id: Long, gesundheitsdatenDTO: GesundheitsdatenDTO) {
        val gesundheitsdaten = gesundheitsdatenRepository.findById(id)
            .orElseThrow { ResponseStatusException(HttpStatus.NOT_FOUND) }
        mapToEntity(gesundheitsdatenDTO, gesundheitsdaten)
        gesundheitsdatenRepository.save(gesundheitsdaten)
    }

    fun delete(id: Long) {
        gesundheitsdatenRepository.deleteById(id)
    }

    private fun mapToDTO(source: Gesundheitsdaten, target: GesundheitsdatenDTO): GesundheitsdatenDTO {
        target.id = source.id
        target.koerpergroesseCm = source.koerpergroesseCm
        target.gewichtKg = source.gewichtKg
        target.raucher = source.raucher
        target.vorerkrankungen = source.vorerkrankungen
        target.vorerkrankungenDetails = source.vorerkrankungenDetails
        target.vorerkrankungenListe = source.vorerkrankungenListeJson?.let {
            jsonMapper.readValue(it, vorerkrankungenListeType)
        }
        target.geplanteEingriffe = source.geplanteEingriffe
        target.risikozuschlagProzent = source.risikozuschlagProzent
        target.vertragId = source.vertrag?.id
        return target
    }

    private fun mapToEntity(source: GesundheitsdatenDTO, target: Gesundheitsdaten): Gesundheitsdaten {
        target.koerpergroesseCm = source.koerpergroesseCm
        target.gewichtKg = source.gewichtKg
        target.raucher = source.raucher
        target.vorerkrankungen = source.vorerkrankungen
        target.vorerkrankungenDetails = source.vorerkrankungenDetails
        source.vorerkrankungenListe?.let { conditions ->
            target.vorerkrankungenListeJson = conditions
                .takeIf { it.isNotEmpty() }
                ?.let { jsonMapper.writeValueAsString(it) }
        }
        source.geplanteEingriffe?.let { target.geplanteEingriffe = it }
        target.risikozuschlagProzent = source.risikozuschlagProzent

        val vertrag: Vertrag? = source.vertragId?.let { id ->
            vertragRepository.findById(id)
                .orElseThrow { ResponseStatusException(HttpStatus.NOT_FOUND, "Vertrag $id nicht gefunden") }
        }
        target.vertrag = vertrag
        return target
    }
}