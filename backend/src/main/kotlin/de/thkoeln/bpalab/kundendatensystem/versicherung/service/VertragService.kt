package de.thkoeln.bpalab.kundendatensystem.versicherung.service

import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Versicherungssparte
import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Vertrag
import de.thkoeln.bpalab.kundendatensystem.versicherung.events.BeforeDeleteKunde
import de.thkoeln.bpalab.kundendatensystem.versicherung.events.BeforeDeleteVersicherungssparte
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.VertragDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.GesundheitsdatenRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.KundeRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.PflegezusatzDetailsRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.TarifRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.VersicherungssparteRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.VertragRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.ZahnzusatzDetailsRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.util.CustomCollectors
import de.thkoeln.bpalab.kundendatensystem.versicherung.util.NotFoundException
import de.thkoeln.bpalab.kundendatensystem.versicherung.util.ReferencedException
import org.springframework.context.event.EventListener
import org.springframework.data.domain.Sort
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional


@Service
class VertragService(
    private val vertragRepository: VertragRepository,
    private val kundeRepository: KundeRepository,
    private val versicherungssparteRepository: VersicherungssparteRepository,
    private val tarifRepository: TarifRepository,
    private val gesundheitsdatenRepository: GesundheitsdatenRepository,
    private val pflegezusatzDetailsService: PflegezusatzDetailsService,
    private val zahnzusatzDetailsService: ZahnzusatzDetailsService,
    private val pflegezusatzDetailsRepository: PflegezusatzDetailsRepository,
    private val zahnzusatzDetailsRepository: ZahnzusatzDetailsRepository
) {

    @Transactional(readOnly = true)
    fun findAll(): List<VertragDTO> {
        val vertrags = vertragRepository.findAll(Sort.by("id"))
        return vertrags.map { vertrag -> mapToDTO(vertrag, VertragDTO()) }
    }

    @Transactional(readOnly = true)
    fun `get`(id: Long): VertragDTO = vertragRepository.findById(id)
            .map { vertrag -> mapToDTO(vertrag, VertragDTO()) }
            .orElseThrow { NotFoundException() }

    @Transactional
    fun create(vertragDTO: VertragDTO): Long {
        val vertrag = Vertrag()
        mapToEntity(vertragDTO, vertrag)
        val savedVertrag = vertragRepository.save(vertrag)
        vertragDTO.pflegezusatzDetailsId?.let { pflegezusatzDetailsService.linkToVertrag(it, savedVertrag) }
        vertragDTO.zahnzusatzDetailsId?.let { zahnzusatzDetailsService.linkToVertrag(it, savedVertrag) }
        return savedVertrag.id!!
    }

    @Transactional
    fun update(id: Long, vertragDTO: VertragDTO) {
        val vertrag = vertragRepository.findById(id)
                .orElseThrow { NotFoundException() }
        mapToEntity(vertragDTO, vertrag)
        val savedVertrag = vertragRepository.save(vertrag)
        vertragDTO.pflegezusatzDetailsId?.let { pflegezusatzDetailsService.linkToVertrag(it, savedVertrag) }
        vertragDTO.zahnzusatzDetailsId?.let { zahnzusatzDetailsService.linkToVertrag(it, savedVertrag) }
    }

    @Transactional
    fun delete(id: Long) {
        val vertrag = vertragRepository.findById(id)
                .orElseThrow { NotFoundException() }
        vertragRepository.delete(vertrag)
    }

    @Transactional
    fun deleteAllVertraegeForDemo(): Long {
        val count = vertragRepository.count()
        pflegezusatzDetailsRepository.deleteAllInBatch()
        zahnzusatzDetailsRepository.deleteAllInBatch()
        gesundheitsdatenRepository.deleteAllInBatch()
        vertragRepository.deleteAllInBatch()
        return count
    }

    private fun mapToDTO(vertrag: Vertrag, vertragDTO: VertragDTO): VertragDTO {
        vertragDTO.id = vertrag.id
        vertragDTO.status = vertrag.status
        vertragDTO.kundennummer = vertrag.kundennummer?.kundennummer
        vertragDTO.zahlungsweise = vertrag.zahlungsweise
        vertragDTO.tarifID = vertrag.tarif?.id
        vertragDTO.tarifName = vertrag.tarif?.tarifName
        vertragDTO.tarifvariante = vertrag.tarif?.tarifvariante
        vertragDTO.grundpraemieMonatlich = vertrag.tarif?.grundpraemieMonatlich
        vertragDTO.deckungssumme = vertrag.tarif?.deckungssumme
        vertragDTO.processInstanceKey = vertrag.processInstanceKey

        val versicherungssparte = vertrag.tarif?.versicherungssparte
        vertragDTO.versicherungssparteName = versicherungssparte?.name
        vertragDTO.versicherungssparteGenehmigungPflicht = versicherungssparte?.genehmigungspflichtig
        vertragDTO.gesundheitspruefungserforderlich = versicherungssparte?.gesundheitspruefungErforderlich
        vertragDTO.berechneteJahrespraemie = vertrag.berechneteJahrespraemie
        vertragDTO.schufaBonitaetsScore = vertrag.schufaBonitaetsScore
        vertragDTO.schufaDokumentName = vertrag.schufaDokumentName
        vertragDTO.schufaAusstellungsdatum = vertrag.schufaAusstellungsdatum
        vertragDTO.schufaNegativmerkmale = vertrag.schufaNegativmerkmale
        vertragDTO.schufaKorrekturHinweis = vertrag.schufaKorrekturHinweis
        vertragDTO.bonitaetAbweichungHinweis = vertrag.bonitaetAbweichungHinweis
        vertragDTO.ablehnungsgrund = vertrag.ablehnungsgrund
        vertragDTO.pruefnotiz = vertrag.pruefnotiz
        vertragDTO.kundeVorname = vertrag.kundennummer?.vorname
        vertragDTO.kundeNachname = vertrag.kundennummer?.nachname
        vertragDTO.kundeEmail = vertrag.kundennummer?.email
        vertragDTO.kundeAnschrift = vertrag.kundennummer?.anschrift

        /*
        vertragDTO.vertragssparte = vertrag.vertragssparte?.id
        val versicherungssparte = versicherungssparteRepository
            .findById(vertragDTO.vertragssparte!!)
            .get()
        vertragDTO.versicherungssparteName = versicherungssparte.name
        vertragDTO.versicherungssparteGenehmigungPflicht = versicherungssparte.genehmigungspflichtig
         */

        return vertragDTO
    }

    //Alt mapToEntity:
    /*
    private fun mapToEntity(vertragDTO: VertragDTO, vertrag: Vertrag): Vertrag {
        vertrag.status = vertragDTO.status
        val kundennummer = if (vertragDTO.kundennummer == null) null else
                kundeRepository.findById(vertragDTO.kundennummer!!)
                .orElseThrow { NotFoundException("kundennummer not found") }
        vertrag.kundennummer = kundennummer
        val vertragssparte = if (vertragDTO.vertragssparte == null) null else
                versicherungssparteRepository.findById(vertragDTO.vertragssparte!!)
                .orElseThrow { NotFoundException("vertragssparte not found") }
        vertrag.vertragssparte = vertragssparte
        return vertrag
    }

     */



    //NEU mapToEntity:

    private fun mapToEntity(vertragDTO: VertragDTO, vertrag: Vertrag): Vertrag {
        vertrag.status = vertragDTO.status
        vertrag.zahlungsweise = vertragDTO.zahlungsweise
        vertragDTO.berechneteJahrespraemie?.let { vertrag.berechneteJahrespraemie = it }
        if (vertragDTO.processInstanceKey != null) {
            vertrag.processInstanceKey = vertragDTO.processInstanceKey
        }
        vertragDTO.schufaBonitaetsScore?.let { vertrag.schufaBonitaetsScore = it }
        vertragDTO.schufaDokumentName?.let { vertrag.schufaDokumentName = it }
        vertragDTO.schufaAusstellungsdatum?.let { vertrag.schufaAusstellungsdatum = it }
        vertragDTO.schufaNegativmerkmale?.let { vertrag.schufaNegativmerkmale = it }
        vertragDTO.schufaKorrekturHinweis?.let { vertrag.schufaKorrekturHinweis = it }
        vertragDTO.bonitaetAbweichungHinweis?.let { vertrag.bonitaetAbweichungHinweis = it }
        vertragDTO.ablehnungsgrund?.let { vertrag.ablehnungsgrund = it }
        vertragDTO.pruefnotiz?.let { vertrag.pruefnotiz = it }
        val kundennummer = if (vertragDTO.kundennummer == null) null else
            kundeRepository.findById(vertragDTO.kundennummer!!)
                .orElseThrow { NotFoundException("kundennummer not found") }
        vertrag.kundennummer = kundennummer

        val tarif = if (vertragDTO.tarifID == null) null else
            tarifRepository.findById(vertragDTO.tarifID!!)
                .orElseThrow { NotFoundException("tarif not found") }
        vertrag.tarif = tarif
        return vertrag
    }


    @EventListener(BeforeDeleteKunde::class)
    fun on(event: BeforeDeleteKunde) {
        val referencedException = ReferencedException()
        val kundennummerVertrag =
                vertragRepository.findFirstByKundennummerKundennummer(event.kundennummer)
        if (kundennummerVertrag != null) {
            referencedException.key = "kunde.vertrag.kundennummer.referenced"
            referencedException.addParam(kundennummerVertrag.id)
            throw referencedException
        }
    }



    fun getVertragValues(): Map<Long, Long> = vertragRepository.findAll(Sort.by("id"))
        .stream()
        .collect(CustomCollectors.toSortedMap(Vertrag::id, Vertrag::id))

    /*
    @EventListener(BeforeDeleteVersicherungssparte::class)
    fun on(event: BeforeDeleteVersicherungssparte) {
        val referencedException = ReferencedException()
        val vertragssparteVertrag = vertragRepository.findFirstByVertragssparteId(event.id)
        if (vertragssparteVertrag != null) {
            referencedException.key = "versicherungssparte.vertrag.vertragssparte.referenced"
            referencedException.addParam(vertragssparteVertrag.id)
            throw referencedException
        }
    }

     */

}
