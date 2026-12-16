package de.thkoeln.bpalab.kundendatensystem.versicherung.service

import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.PrivathaftpflichtDetails
import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Vertrag
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.PrivathaftpflichtDetailsDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.PrivathaftpflichtDetailsRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.VertragRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.util.NotFoundException
import org.springframework.data.domain.Sort
import org.springframework.stereotype.Service

@Service
class PrivathaftpflichtDetailsService(
    private val privathaftpflichtDetailsRepository: PrivathaftpflichtDetailsRepository,
    private val vertragRepository: VertragRepository
) {

    fun findAll(): List<PrivathaftpflichtDetailsDTO> =
        privathaftpflichtDetailsRepository.findAll(Sort.by("id"))
            .map { details -> mapToDTO(details) }

    fun `get`(id: Long): PrivathaftpflichtDetailsDTO =
        privathaftpflichtDetailsRepository.findById(id)
            .map { details -> mapToDTO(details) }
            .orElseThrow { NotFoundException() }

    fun create(dto: PrivathaftpflichtDetailsDTO): Long {
        val details = PrivathaftpflichtDetails()
        mapToEntity(dto, details)
        return privathaftpflichtDetailsRepository.save(details).id!!
    }

    fun update(id: Long, dto: PrivathaftpflichtDetailsDTO) {
        val details = privathaftpflichtDetailsRepository.findById(id)
            .orElseThrow { NotFoundException() }
        mapToEntity(dto, details)
        privathaftpflichtDetailsRepository.save(details)
    }

    fun linkToVertrag(id: Long, vertrag: Vertrag) {
        val details = privathaftpflichtDetailsRepository.findById(id)
            .orElseThrow { NotFoundException("PrivathaftpflichtDetails not found") }
        details.vertrag = vertrag
        privathaftpflichtDetailsRepository.save(details)
    }

    fun delete(id: Long) {
        val details = privathaftpflichtDetailsRepository.findById(id)
            .orElseThrow { NotFoundException() }
        privathaftpflichtDetailsRepository.delete(details)
    }

    private fun mapToDTO(details: PrivathaftpflichtDetails): PrivathaftpflichtDetailsDTO =
        PrivathaftpflichtDetailsDTO().also { dto ->
            dto.id = details.id
            dto.tarifart = details.tarifart
            dto.vorversicherungSchadenfrei = details.vorversicherungSchadenfrei
            dto.vorversicherungGekuendigt = details.vorversicherungGekuendigt
            dto.vorschadenAnzahl = details.vorschadenAnzahl
            dto.vorschadenHoehe = details.vorschadenHoehe
            dto.kleintiereVorhanden = details.kleintiereVorhanden
            dto.ehrenamtAktiv = details.ehrenamtAktiv
            dto.immobilienbesitz = details.immobilienbesitz
            dto.vertragId = details.vertrag?.id
        }

    private fun mapToEntity(dto: PrivathaftpflichtDetailsDTO, details: PrivathaftpflichtDetails) {
        details.tarifart = dto.tarifart
        details.vorversicherungSchadenfrei = dto.vorversicherungSchadenfrei
        details.vorversicherungGekuendigt = dto.vorversicherungGekuendigt
        details.vorschadenAnzahl = dto.vorschadenAnzahl
        details.vorschadenHoehe = dto.vorschadenHoehe
        details.kleintiereVorhanden = dto.kleintiereVorhanden
        details.ehrenamtAktiv = dto.ehrenamtAktiv
        details.immobilienbesitz = dto.immobilienbesitz
        dto.vertragId?.let { vertragId ->
            details.vertrag = vertragRepository.findById(vertragId)
                .orElseThrow { NotFoundException("vertrag not found") }
        }
    }
}
