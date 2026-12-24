package de.thkoeln.bpalab.kundendatensystem.versicherung.service

import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.KfzVersicherungDetails
import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Vertrag
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.KfzVersicherungDetailsDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.FahrzeugRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.KfzVersicherungDetailsRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.util.NotFoundException
import org.springframework.data.domain.Sort
import org.springframework.stereotype.Service

@Service
class KfzVersicherungDetailsService(
    private val kfzVersicherungDetailsRepository: KfzVersicherungDetailsRepository,
    private val fahrzeugRepository: FahrzeugRepository
) {

    fun findAll(): List<KfzVersicherungDetailsDTO> {
        val detailsList = kfzVersicherungDetailsRepository.findAll(Sort.by("id"))
        return detailsList.map { details -> mapToDTO(details, KfzVersicherungDetailsDTO()) }
    }

    fun `get`(id: Long): KfzVersicherungDetailsDTO =
        kfzVersicherungDetailsRepository.findById(id)
            .map { details -> mapToDTO(details, KfzVersicherungDetailsDTO()) }
            .orElseThrow { NotFoundException() }

    fun create(dto: KfzVersicherungDetailsDTO): Long {
        val details = KfzVersicherungDetails()
        mapToEntity(dto, details)
        return kfzVersicherungDetailsRepository.save(details).id!!
    }

    fun update(id: Long, dto: KfzVersicherungDetailsDTO) {
        val details = kfzVersicherungDetailsRepository.findById(id)
            .orElseThrow { NotFoundException() }
        mapToEntity(dto, details)
        kfzVersicherungDetailsRepository.save(details)
    }

    fun delete(id: Long) {
        val details = kfzVersicherungDetailsRepository.findById(id)
            .orElseThrow { NotFoundException() }
        kfzVersicherungDetailsRepository.delete(details)
    }

    fun findByFahrzeugFin(fin: String): List<KfzVersicherungDetailsDTO> =
        kfzVersicherungDetailsRepository.findByFahrzeugFin(fin)
            .map { details -> mapToDTO(details, KfzVersicherungDetailsDTO()) }

    fun linkToVertrag(detailsId: Long, vertrag: Vertrag) {
        val details = kfzVersicherungDetailsRepository.findById(detailsId)
            .orElseThrow { NotFoundException("kfzVersicherungDetails not found with id: $detailsId") }
        details.vertrag = vertrag
        kfzVersicherungDetailsRepository.save(details)
    }

    fun mapToDTO(details: KfzVersicherungDetails, dto: KfzVersicherungDetailsDTO): KfzVersicherungDetailsDTO {
        dto.id = details.id
        dto.fahrzeugFin = details.fahrzeug?.fin
        dto.tarifvariante = details.tarifvariante
        dto.kennzeichen = details.kennzeichen
        dto.hsn = details.hsn
        dto.tsn = details.tsn
        dto.jahreskilometer = details.jahreskilometer
        dto.stellplatz = details.stellplatz
        dto.juengsterFahrer_Date = details.juengsterFahrer_Date
        dto.sfKlasseHaftpflicht = details.sfKlasseHaftpflicht
        dto.sfKlasseVollkasko = details.sfKlasseVollkasko
        return dto
    }

    fun mapToEntity(dto: KfzVersicherungDetailsDTO, details: KfzVersicherungDetails): KfzVersicherungDetails {
        val fahrzeugFin = dto.fahrzeugFin
            ?: throw NotFoundException("fahrzeugFin must not be null")

        val fahrzeug = fahrzeugRepository.findById(fahrzeugFin)
            .orElseThrow { NotFoundException("fahrzeug not found with fin: $fahrzeugFin") }

        details.fahrzeug = fahrzeug
        details.tarifvariante = dto.tarifvariante
        details.kennzeichen = dto.kennzeichen
        details.hsn = dto.hsn
        details.tsn = dto.tsn
        details.jahreskilometer = dto.jahreskilometer
        details.stellplatz = dto.stellplatz
        details.juengsterFahrer_Date = dto.juengsterFahrer_Date
        details.sfKlasseHaftpflicht = dto.sfKlasseHaftpflicht
        details.sfKlasseVollkasko = dto.sfKlasseVollkasko
        return details
    }
}