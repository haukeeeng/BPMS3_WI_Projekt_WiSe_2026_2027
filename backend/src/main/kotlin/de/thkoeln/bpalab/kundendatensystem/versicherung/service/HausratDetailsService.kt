package de.thkoeln.bpalab.kundendatensystem.versicherung.service

import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.HausratDetails
import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Vertrag
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.HausratDetailsDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.HausratDetailsRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.VertragRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.util.NotFoundException
import org.springframework.data.domain.Sort
import org.springframework.stereotype.Service

@Service
class HausratDetailsService(
    private val hausratDetailsRepository: HausratDetailsRepository,
    private val vertragRepository: VertragRepository
) {

    fun findAll(): List<HausratDetailsDTO> =
        hausratDetailsRepository.findAll(Sort.by("id"))
            .map { details -> mapToDTO(details) }

    fun `get`(id: Long): HausratDetailsDTO =
        hausratDetailsRepository.findById(id)
            .map { details -> mapToDTO(details) }
            .orElseThrow { NotFoundException() }

    fun create(dto: HausratDetailsDTO): Long {
        val details = HausratDetails()
        mapToEntity(dto, details)
        return hausratDetailsRepository.save(details).id!!
    }

    fun update(id: Long, dto: HausratDetailsDTO) {
        val details = hausratDetailsRepository.findById(id)
            .orElseThrow { NotFoundException() }
        mapToEntity(dto, details)
        hausratDetailsRepository.save(details)
    }

    fun linkToVertrag(id: Long, vertrag: Vertrag) {
        val details = hausratDetailsRepository.findById(id)
            .orElseThrow { NotFoundException("HausratDetails not found") }
        details.vertrag = vertrag
        hausratDetailsRepository.save(details)
    }

    fun delete(id: Long) {
        val details = hausratDetailsRepository.findById(id)
            .orElseThrow { NotFoundException() }
        hausratDetailsRepository.delete(details)
    }

    private fun mapToDTO(details: HausratDetails): HausratDetailsDTO =
        HausratDetailsDTO().also { dto ->
            dto.id = details.id
            dto.wohnflaecheQm = details.wohnflaecheQm
            dto.gebaeudeart = details.gebaeudeart
            dto.bauartklasse = details.bauartklasse
            dto.wohnungslage = details.wohnungslage
            dto.sicherheitsstandard = details.sicherheitsstandard
            dto.vorschadenAnzahl = details.vorschadenAnzahl
            dto.vorschadenArt = details.vorschadenArt
            dto.fahrraddiebstahlAktiv = details.fahrraddiebstahlAktiv
            dto.fahrraddiebstahlSumme = details.fahrraddiebstahlSumme
            dto.elementarschaedenAktiv = details.elementarschaedenAktiv
            dto.glasbruchAktiv = details.glasbruchAktiv
            dto.vertragId = details.vertrag?.id
        }

    private fun mapToEntity(dto: HausratDetailsDTO, details: HausratDetails) {
        details.wohnflaecheQm = dto.wohnflaecheQm
        details.gebaeudeart = dto.gebaeudeart
        details.bauartklasse = dto.bauartklasse
        details.wohnungslage = dto.wohnungslage
        details.sicherheitsstandard = dto.sicherheitsstandard
        details.vorschadenAnzahl = dto.vorschadenAnzahl
        details.vorschadenArt = dto.vorschadenArt
        details.fahrraddiebstahlAktiv = dto.fahrraddiebstahlAktiv
        details.fahrraddiebstahlSumme = dto.fahrraddiebstahlSumme
        details.elementarschaedenAktiv = dto.elementarschaedenAktiv
        details.glasbruchAktiv = dto.glasbruchAktiv
        dto.vertragId?.let { vertragId ->
            details.vertrag = vertragRepository.findById(vertragId)
                .orElseThrow { NotFoundException("vertrag not found") }
        }
    }
}
