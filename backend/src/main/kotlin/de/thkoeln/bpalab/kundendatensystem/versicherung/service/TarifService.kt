package de.thkoeln.bpalab.kundendatensystem.versicherung.service

import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Tarif
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.TarifDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.TarifRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.VersicherungssparteRepository
import org.springframework.data.domain.Sort
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.server.ResponseStatusException

@Service
@Transactional
class TarifService(
    private val tarifRepository: TarifRepository,
    private val versicherungssparteRepository: VersicherungssparteRepository
) {

    fun findAll(): List<TarifDTO> {
        val tarife = tarifRepository.findAll(Sort.by("id"))
        return tarife.map { tarif -> mapToDTO(tarif, TarifDTO()) }
    }

    fun get(id: Long): TarifDTO {
        return tarifRepository.findById(id)
            .map { tarif -> mapToDTO(tarif, TarifDTO()) }
            .orElseThrow { ResponseStatusException(HttpStatus.NOT_FOUND) }
    }

    fun create(tarifDTO: TarifDTO): Long {
        val tarif = Tarif()
        mapToEntity(tarifDTO, tarif)
        return tarifRepository.save(tarif).id!!
    }

    fun update(id: Long, tarifDTO: TarifDTO) {
        val tarif = tarifRepository.findById(id)
            .orElseThrow { ResponseStatusException(HttpStatus.NOT_FOUND) }
        mapToEntity(tarifDTO, tarif)
        tarifRepository.save(tarif)
    }

    fun delete(id: Long) {
        tarifRepository.deleteById(id)
    }

    private fun mapToDTO(source: Tarif, target: TarifDTO): TarifDTO {
        target.id = source.id
        target.tarifName = source.tarifName
        target.tarifvariante = source.tarifvariante
        target.grundpraemieMonatlich = source.grundpraemieMonatlich
        target.basisJahrespraemie = source.basisJahrespraemie
        target.deckungssumme = source.deckungssumme
        target.beschreibung = source.beschreibung
        target.versicherungssparteId = source.versicherungssparte?.id
        return target
    }

    private fun mapToEntity(source: TarifDTO, target: Tarif): Tarif {
        target.tarifName = source.tarifName
        target.tarifvariante = source.tarifvariante
        target.grundpraemieMonatlich = source.grundpraemieMonatlich
        target.basisJahrespraemie = source.basisJahrespraemie
        target.deckungssumme = source.deckungssumme
        target.beschreibung = source.beschreibung
        target.versicherungssparte = source.versicherungssparteId?.let { id ->
            versicherungssparteRepository.findById(id)
                .orElseThrow { ResponseStatusException(HttpStatus.NOT_FOUND, "Versicherungssparte $id nicht gefunden") }
        }
        return target
    }
}