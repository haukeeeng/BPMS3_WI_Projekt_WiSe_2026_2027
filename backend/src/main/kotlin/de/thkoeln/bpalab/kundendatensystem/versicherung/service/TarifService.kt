package de.thkoeln.bpalab.kundendatensystem.versicherung.service

import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Tarif
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.TarifDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.TarifRepository
import org.springframework.data.domain.Sort
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.web.server.ResponseStatusException

@Service
class TarifService(
    private val tarifRepository: TarifRepository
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
        // Weitere Felder hier ergänzen, z. B.:
        // target.bezeichnung = source.bezeichnung
        // target.beitrag = source.beitrag
        return target
    }

    private fun mapToEntity(source: TarifDTO, target: Tarif): Tarif {
        // Weitere Felder hier ergänzen, z. B.:
        // target.bezeichnung = source.bezeichnung
        // target.beitrag = source.beitrag
        return target
    }
}