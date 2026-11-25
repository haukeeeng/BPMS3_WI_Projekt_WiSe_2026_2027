package de.thkoeln.bpalab.kundendatensystem.versicherung.service

import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Mitarbeiter
import de.thkoeln.bpalab.kundendatensystem.versicherung.events.BeforeDeleteMitarbeiter
import de.thkoeln.bpalab.kundendatensystem.versicherung.events.BeforeDeleteVersicherungssparte
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.MitarbeiterDTO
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
class MitarbeiterService(
    private val mitarbeiterRepository: MitarbeiterRepository,
    private val versicherungssparteRepository: VersicherungssparteRepository,
    private val publisher: ApplicationEventPublisher
) {

    fun findAll(): List<MitarbeiterDTO> {
        val mitarbeiters = mitarbeiterRepository.findAll(Sort.by("id"))
        return mitarbeiters.map { mitarbeiter -> mapToDTO(mitarbeiter, MitarbeiterDTO()) }
    }

    fun `get`(id: Long): MitarbeiterDTO = mitarbeiterRepository.findById(id)
        .map { mitarbeiter -> mapToDTO(mitarbeiter, MitarbeiterDTO()) }
        .orElseThrow { NotFoundException() }

    fun create(mitarbeiterDTO: MitarbeiterDTO): Long {
        val mitarbeiter = Mitarbeiter()
        mapToEntity(mitarbeiterDTO, mitarbeiter)
        return mitarbeiterRepository.save(mitarbeiter).id!!
    }

    fun update(id: Long, mitarbeiterDTO: MitarbeiterDTO) {
        val mitarbeiter = mitarbeiterRepository.findById(id)
            .orElseThrow { NotFoundException() }
        mapToEntity(mitarbeiterDTO, mitarbeiter)
        mitarbeiterRepository.save(mitarbeiter)
    }

    fun delete(id: Long) {
        val mitarbeiter = mitarbeiterRepository.findById(id)
            .orElseThrow { NotFoundException() }
        publisher.publishEvent(BeforeDeleteMitarbeiter(id))
        mitarbeiterRepository.delete(mitarbeiter)
    }

    private fun mapToDTO(mitarbeiter: Mitarbeiter, mitarbeiterDTO: MitarbeiterDTO): MitarbeiterDTO {
        mitarbeiterDTO.id = mitarbeiter.id
        mitarbeiterDTO.vorname = mitarbeiter.vorname
        mitarbeiterDTO.nachname = mitarbeiter.nachname
        mitarbeiterDTO.email = mitarbeiter.email
        mitarbeiterDTO.vertragssparte = mitarbeiter.vertragssparte?.id
        return mitarbeiterDTO
    }

    private fun mapToEntity(mitarbeiterDTO: MitarbeiterDTO, mitarbeiter: Mitarbeiter): Mitarbeiter {
        mitarbeiter.vorname = mitarbeiterDTO.vorname
        mitarbeiter.nachname = mitarbeiterDTO.nachname
        mitarbeiter.email = mitarbeiterDTO.email
        val vertragssparte = if (mitarbeiterDTO.vertragssparte == null) null else
            versicherungssparteRepository.findById(mitarbeiterDTO.vertragssparte!!)
                .orElseThrow { NotFoundException("vertragssparte not found") }
        mitarbeiter.vertragssparte = vertragssparte
        return mitarbeiter
    }

    fun vertragssparteExists(id: Long?): Boolean =
        mitarbeiterRepository.existsByVertragssparteId(id)

    fun getMitarbeiterValues(): Map<Long, Long> = mitarbeiterRepository.findAll(Sort.by("id"))
        .stream()
        .collect(CustomCollectors.toSortedMap(Mitarbeiter::id, Mitarbeiter::id))

    @EventListener(BeforeDeleteVersicherungssparte::class)
    fun on(event: BeforeDeleteVersicherungssparte) {
        val referencedException = ReferencedException()
        val vertragssparteMitarbeiter = mitarbeiterRepository.findFirstByVertragssparteId(event.id)
        if (vertragssparteMitarbeiter != null) {
            referencedException.key = "versicherungssparte.mitarbeiter.vertragssparte.referenced"
            referencedException.addParam(vertragssparteMitarbeiter.id)
            throw referencedException
        }
    }

}
