package de.thkoeln.bpalab.kundendatensystem.versicherung.service

import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Vertrag
import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.ZahnzusatzDetails
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.ZahnzusatzDetailsDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.VertragRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.ZahnzusatzDetailsRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.util.NotFoundException
import org.springframework.data.domain.Sort
import org.springframework.stereotype.Service

@Service
class ZahnzusatzDetailsService(
    private val zahnzusatzDetailsRepository: ZahnzusatzDetailsRepository,
    private val vertragRepository: VertragRepository
) {

    fun findAll(): List<ZahnzusatzDetailsDTO> =
        zahnzusatzDetailsRepository.findAll(Sort.by("id"))
            .map(::mapToDTO)

    fun `get`(id: Long): ZahnzusatzDetailsDTO =
        zahnzusatzDetailsRepository.findById(id)
            .map(::mapToDTO)
            .orElseThrow { NotFoundException() }

    fun create(dto: ZahnzusatzDetailsDTO): Long {
        val details = ZahnzusatzDetails()
        mapToEntity(dto, details)
        return zahnzusatzDetailsRepository.save(details).id!!
    }

    fun update(id: Long, dto: ZahnzusatzDetailsDTO) {
        val details = zahnzusatzDetailsRepository.findById(id)
            .orElseThrow { NotFoundException() }
        mapToEntity(dto, details)
        zahnzusatzDetailsRepository.save(details)
    }

    fun linkToVertrag(id: Long, vertrag: Vertrag) {
        val details = zahnzusatzDetailsRepository.findById(id)
            .orElseThrow { NotFoundException("ZahnzusatzDetails not found") }
        details.vertrag = vertrag
        zahnzusatzDetailsRepository.save(details)
    }

    fun delete(id: Long) {
        val details = zahnzusatzDetailsRepository.findById(id)
            .orElseThrow { NotFoundException() }
        zahnzusatzDetailsRepository.delete(details)
    }

    private fun mapToDTO(details: ZahnzusatzDetails): ZahnzusatzDetailsDTO =
        ZahnzusatzDetailsDTO().also { dto ->
            dto.id = details.id
            dto.fehlendeZaehneAnzahl = details.fehlendeZaehneAnzahl
            dto.vorhandenerZahnersatzAnzahl = details.vorhandenerZahnersatzAnzahl
            dto.zahnersatzErneuerungsbeduerftig = details.zahnersatzErneuerungsbeduerftig
            dto.angerateneBehandlungen = details.angerateneBehandlungen
            dto.angerateneBehandlungenDetails = details.angerateneBehandlungenDetails
            dto.zahnfehlstellungenVorhanden = details.zahnfehlstellungenVorhanden
            dto.kieferorthopaedieGeplant = details.kieferorthopaedieGeplant
            dto.laufendeBehandlung = details.laufendeBehandlung
            dto.gewuenschterErstattungssatzProzent = details.gewuenschterErstattungssatzProzent
            dto.knirscherschieneVerordnet = details.knirscherschieneVerordnet
            dto.parodontoseBehandlung = details.parodontoseBehandlung
            dto.vertragId = details.vertrag?.id
        }

    private fun mapToEntity(dto: ZahnzusatzDetailsDTO, details: ZahnzusatzDetails) {
        details.fehlendeZaehneAnzahl = dto.fehlendeZaehneAnzahl
        details.vorhandenerZahnersatzAnzahl = dto.vorhandenerZahnersatzAnzahl
        details.zahnersatzErneuerungsbeduerftig = dto.zahnersatzErneuerungsbeduerftig
        details.angerateneBehandlungen = dto.angerateneBehandlungen
        details.angerateneBehandlungenDetails = dto.angerateneBehandlungenDetails
        details.zahnfehlstellungenVorhanden = dto.zahnfehlstellungenVorhanden
        details.kieferorthopaedieGeplant = dto.kieferorthopaedieGeplant
        details.laufendeBehandlung = dto.laufendeBehandlung
        details.gewuenschterErstattungssatzProzent = dto.gewuenschterErstattungssatzProzent
        details.knirscherschieneVerordnet = dto.knirscherschieneVerordnet
        details.parodontoseBehandlung = dto.parodontoseBehandlung
        dto.vertragId?.let { vertragId ->
            details.vertrag = vertragRepository.findById(vertragId)
                .orElseThrow { NotFoundException("vertrag not found") }
        }
    }
}
