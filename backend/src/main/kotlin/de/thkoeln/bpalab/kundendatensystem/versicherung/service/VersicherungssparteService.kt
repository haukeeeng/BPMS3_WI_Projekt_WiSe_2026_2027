package de.thkoeln.bpalab.kundendatensystem.versicherung.service

import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Versicherungssparte
import de.thkoeln.bpalab.kundendatensystem.versicherung.events.BeforeDeleteMitarbeiter
import de.thkoeln.bpalab.kundendatensystem.versicherung.events.BeforeDeleteVersicherungssparte
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.VersicherungssparteDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.MitarbeiterRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.VersicherungssparteRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.util.CustomCollectors
import de.thkoeln.bpalab.kundendatensystem.versicherung.util.NotFoundException
import de.thkoeln.bpalab.kundendatensystem.versicherung.util.ReferencedException
import org.springframework.context.ApplicationEventPublisher
import org.springframework.context.event.EventListener
import org.springframework.data.domain.Sort
import org.springframework.stereotype.Service


@Service
class VersicherungssparteService(
    private val versicherungssparteRepository: VersicherungssparteRepository,
    private val mitarbeiterRepository: MitarbeiterRepository,
    private val publisher: ApplicationEventPublisher
) {

    fun findAll(): List<VersicherungssparteDTO> {
        val versicherungsspartes = versicherungssparteRepository.findAll(Sort.by("id"))
        return versicherungsspartes.map { versicherungssparte -> mapToDTO(versicherungssparte,
                VersicherungssparteDTO()) }
    }

    fun `get`(id: Long): VersicherungssparteDTO = versicherungssparteRepository.findById(id)
            .map { versicherungssparte -> mapToDTO(versicherungssparte, VersicherungssparteDTO()) }
            .orElseThrow { NotFoundException() }

    fun create(versicherungssparteDTO: VersicherungssparteDTO): Long {
        val versicherungssparte = Versicherungssparte()
        mapToEntity(versicherungssparteDTO, versicherungssparte)
        return versicherungssparteRepository.save(versicherungssparte).id!!
    }

    fun update(id: Long, versicherungssparteDTO: VersicherungssparteDTO) {
        val versicherungssparte = versicherungssparteRepository.findById(id)
                .orElseThrow { NotFoundException() }
        mapToEntity(versicherungssparteDTO, versicherungssparte)
        versicherungssparteRepository.save(versicherungssparte)
    }

    fun delete(id: Long) {
        val versicherungssparte = versicherungssparteRepository.findById(id)
                .orElseThrow { NotFoundException() }
        publisher.publishEvent(BeforeDeleteVersicherungssparte(id))
        versicherungssparteRepository.delete(versicherungssparte)
    }

    private fun mapToDTO(versicherungssparte: Versicherungssparte,
            versicherungssparteDTO: VersicherungssparteDTO): VersicherungssparteDTO {
        versicherungssparteDTO.id = versicherungssparte.id
        versicherungssparteDTO.name = versicherungssparte.name
        versicherungssparteDTO.genehmigungspflichtig = versicherungssparte.genehmigungspflichtig
        versicherungssparteDTO.verantwortlich = versicherungssparte.verantwortlich?.id
        versicherungssparteDTO.gesundheitspruefungErforderlich = versicherungssparte.gesundheitspruefungErforderlich
        return versicherungssparteDTO
    }

    private fun mapToEntity(versicherungssparteDTO: VersicherungssparteDTO,
            versicherungssparte: Versicherungssparte): Versicherungssparte {
        versicherungssparte.name = versicherungssparteDTO.name
        versicherungssparte.genehmigungspflichtig = versicherungssparteDTO.genehmigungspflichtig
        versicherungssparte.gesundheitspruefungErforderlich = versicherungssparteDTO.gesundheitspruefungErforderlich
        val verantwortlich = if (versicherungssparteDTO.verantwortlich == null) null else
                mitarbeiterRepository.findById(versicherungssparteDTO.verantwortlich!!)
                .orElseThrow { NotFoundException("verantwortlich not found") }
        versicherungssparte.verantwortlich = verantwortlich
        return versicherungssparte
    }

    fun verantwortlichExists(id: Long?): Boolean =
            versicherungssparteRepository.existsByVerantwortlichId(id)

    fun getVersicherungssparteValues(): Map<Long, Long> =
            versicherungssparteRepository.findAll(Sort.by("id"))
            .stream()
            .collect(CustomCollectors.toSortedMap(Versicherungssparte::id, Versicherungssparte::id))

    @EventListener(BeforeDeleteMitarbeiter::class)
    fun on(event: BeforeDeleteMitarbeiter) {
        val referencedException = ReferencedException()
        val verantwortlichVersicherungssparte =
                versicherungssparteRepository.findFirstByVerantwortlichId(event.id)
        if (verantwortlichVersicherungssparte != null) {
            referencedException.key = "mitarbeiter.versicherungssparte.verantwortlich.referenced"
            referencedException.addParam(verantwortlichVersicherungssparte.id)
            throw referencedException
        }
    }

}
