package de.thkoeln.bpalab.kundendatensystem.versicherung.service

import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.PflegezusatzDetails
import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Vertrag
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.PflegezusatzDetailsDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.PflegezusatzDetailsRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.VertragRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.util.NotFoundException
import org.springframework.data.domain.Sort
import org.springframework.stereotype.Service

@Service
class PflegezusatzDetailsService(
    private val pflegezusatzDetailsRepository: PflegezusatzDetailsRepository,
    private val vertragRepository: VertragRepository
) {

    fun findAll(): List<PflegezusatzDetailsDTO> =
        pflegezusatzDetailsRepository.findAll(Sort.by("id"))
            .map(::mapToDTO)

    fun `get`(id: Long): PflegezusatzDetailsDTO =
        pflegezusatzDetailsRepository.findById(id)
            .map(::mapToDTO)
            .orElseThrow { NotFoundException() }

    fun create(dto: PflegezusatzDetailsDTO): Long {
        val details = PflegezusatzDetails()
        mapToEntity(dto, details)
        return pflegezusatzDetailsRepository.save(details).id!!
    }

    fun update(id: Long, dto: PflegezusatzDetailsDTO) {
        val details = pflegezusatzDetailsRepository.findById(id)
            .orElseThrow { NotFoundException() }
        mapToEntity(dto, details)
        pflegezusatzDetailsRepository.save(details)
    }

    fun linkToVertrag(id: Long, vertrag: Vertrag) {
        val details = pflegezusatzDetailsRepository.findById(id)
            .orElseThrow { NotFoundException("PflegezusatzDetails not found") }
        details.vertrag = vertrag
        pflegezusatzDetailsRepository.save(details)
    }

    fun delete(id: Long) {
        val details = pflegezusatzDetailsRepository.findById(id)
            .orElseThrow { NotFoundException() }
        pflegezusatzDetailsRepository.delete(details)
    }

    private fun mapToDTO(details: PflegezusatzDetails): PflegezusatzDetailsDTO =
        PflegezusatzDetailsDTO().also { dto ->
            dto.id = details.id
            dto.pflegegradStatus = details.pflegegradStatus
            dto.einschraenkungenAlltag = details.einschraenkungenAlltag
            dto.einschraenkungenDetails = details.einschraenkungenDetails
            dto.schwerbehindertenausweis = details.schwerbehindertenausweis
            dto.fruehererAntragAbgelehnt = details.fruehererAntragAbgelehnt
            dto.vorversicherungPflegeVorhanden = details.vorversicherungPflegeVorhanden
            dto.versorgungsart = details.versorgungsart
            dto.gewuenschteMonatsrente = details.gewuenschteMonatsrente
            dto.gewuenschterTagessatz = details.gewuenschterTagessatz
            dto.dynamikAktiv = details.dynamikAktiv
            dto.vertragId = details.vertrag?.id
        }

    private fun mapToEntity(dto: PflegezusatzDetailsDTO, details: PflegezusatzDetails) {
        details.pflegegradStatus = dto.pflegegradStatus
        details.einschraenkungenAlltag = dto.einschraenkungenAlltag
        details.einschraenkungenDetails = dto.einschraenkungenDetails
        details.schwerbehindertenausweis = dto.schwerbehindertenausweis
        details.fruehererAntragAbgelehnt = dto.fruehererAntragAbgelehnt
        details.vorversicherungPflegeVorhanden = dto.vorversicherungPflegeVorhanden
        details.versorgungsart = dto.versorgungsart
        details.gewuenschteMonatsrente = dto.gewuenschteMonatsrente
        details.gewuenschterTagessatz = dto.gewuenschterTagessatz
        details.dynamikAktiv = dto.dynamikAktiv
        dto.vertragId?.let { vertragId ->
            details.vertrag = vertragRepository.findById(vertragId)
                .orElseThrow { NotFoundException("vertrag not found") }
        }
    }
}
