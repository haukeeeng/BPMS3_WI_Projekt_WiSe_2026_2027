package de.thkoeln.bpalab.kundendatensystem.versicherung.service

import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Kunde
import de.thkoeln.bpalab.kundendatensystem.versicherung.events.BeforeDeleteKunde
import de.thkoeln.bpalab.kundendatensystem.versicherung.events.BeforeDeleteMitarbeiter
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.KundeDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.KundeRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.MitarbeiterRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.VertragRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.util.CustomCollectors
import de.thkoeln.bpalab.kundendatensystem.versicherung.util.NotFoundException
import de.thkoeln.bpalab.kundendatensystem.versicherung.util.ReferencedException
import org.springframework.context.ApplicationEventPublisher
import org.springframework.context.event.EventListener
import org.springframework.data.domain.Sort
import org.springframework.stereotype.Service
import java.lang.Long
import kotlin.String
import kotlin.collections.List
import kotlin.collections.Map
import kotlin.collections.emptyList
import kotlin.collections.map
import kotlin.collections.toMutableSet
import kotlin.plus


@Service
class KundeService(
    private val kundeRepository: KundeRepository,
    private val mitarbeiterRepository: MitarbeiterRepository,
    private val vertragRepository: VertragRepository,
    private val vertragService: VertragService,
    private val publisher: ApplicationEventPublisher
) {

    fun findAll(): List<KundeDTO> {
        val kundes = kundeRepository.findAll(Sort.by("kundennummer"))
        return kundes.map { kunde -> mapToDTO(kunde, KundeDTO()) }
    }

    fun `get`(kundennummer: String): KundeDTO = kundeRepository.findById(kundennummer)
            .map { kunde -> mapToDTO(kunde, KundeDTO()) }
            .orElseThrow { NotFoundException() }

    fun create(kundeDTO: KundeDTO): String {
        val kunde = Kunde()
        kunde.kundennummer = getNextKundennummer()
        mapToEntity(kundeDTO, kunde)
        return kundeRepository.save(kunde).kundennummer!!
    }

    fun update(kundennummer: String, kundeDTO: KundeDTO) {
        val kunde = kundeRepository.findById(kundennummer)
                .orElseThrow { NotFoundException() }
        mapToEntity(kundeDTO, kunde)
        kundeRepository.save(kunde)
    }

    fun delete(kundennummer: String) {
        val kunde = kundeRepository.findById(kundennummer)
                .orElseThrow { NotFoundException() }
        publisher.publishEvent(BeforeDeleteKunde(kundennummer))
        kundeRepository.delete(kunde)
    }

    private fun mapToDTO(kunde: Kunde, kundeDTO: KundeDTO): KundeDTO {
        kundeDTO.kundennummer = kunde.kundennummer
        kundeDTO.vorname = kunde.vorname
        kundeDTO.nachname = kunde.nachname
        kundeDTO.geburtsdatum = kunde.geburtsdatum
        kundeDTO.strasse = kunde.strasse
        kundeDTO.hausnummer = kunde.hausnummer
        kundeDTO.plz = kunde.plz
        kundeDTO.ort = kunde.ort
        kundeDTO.anschrift = kunde.anschrift
        kundeDTO.bonitaetsScore = kunde.bonitaetsScore
        kundeDTO.berufsgruppe = kunde.berufsgruppe
        kundeDTO.iban = kunde.iban
        kundeDTO.loeschvermerk = kunde.loeschvermerk
        kundeDTO.email = kunde.email
        kundeDTO.telefonnummer = kunde.telefonnummer
        kundeDTO.vertriebsmitarbeiter = kunde.vertriebsmitarbeiter?.id
        val mitarbeiterOpt = mitarbeiterRepository.findById(kunde.vertriebsmitarbeiter?.id!!)
                                                .get()
        kundeDTO.vertriebsmitarbeiterName = mitarbeiterOpt.vorname + " " + mitarbeiterOpt.nachname
        kundeDTO.vertraege = kunde.vertraege
            .map { vertrag -> vertrag.id!! }
        kundeDTO.vertraegeNamen = kunde.vertraege
            .map {vertrag -> vertragService.get(vertrag.id!!)}
        return kundeDTO
    }

    private fun mapToEntity(kundeDTO: KundeDTO, kunde: Kunde): Kunde {
        kunde.vorname = kundeDTO.vorname
        kunde.nachname = kundeDTO.nachname
        kunde.geburtsdatum = kundeDTO.geburtsdatum
        kunde.strasse = kundeDTO.strasse
        kunde.hausnummer = kundeDTO.hausnummer
        kunde.plz = kundeDTO.plz
        kunde.ort = kundeDTO.ort
        kunde.anschrift = kundeDTO.anschrift
        kunde.bonitaetsScore = kundeDTO.bonitaetsScore
        kunde.berufsgruppe = kundeDTO.berufsgruppe
        kunde.iban = kundeDTO.iban
        kunde.loeschvermerk = kundeDTO.loeschvermerk
        kunde.email = kundeDTO.email
        kundeDTO.telefonnummer?.let { kunde.telefonnummer = it }
        val vertriebsmitarbeiter =
            if (kundeDTO.vertriebsmitarbeiter == null) null
            else
                mitarbeiterRepository.findById(kundeDTO.vertriebsmitarbeiter!!)
                    .orElseThrow { NotFoundException("vertriebsmitarbeiter not found") }
        kunde.vertriebsmitarbeiter = vertriebsmitarbeiter
        val vertraege = vertragRepository.findAllById(kundeDTO.vertraege ?: emptyList())
        if (vertraege.size != (if (kundeDTO.vertraege == null) 0
        else kundeDTO.vertraege!!.size)) {
            throw NotFoundException("one of vertraege not found")
        }
        kunde.vertraege = vertraege.toMutableSet()
        return kunde
    }

    fun getKundeValues(): Map<String, String>? = kundeRepository.findAll(Sort.by("kundennummer"))
            .stream()
            .collect(CustomCollectors.toSortedMap(Kunde::kundennummer, Kunde::kundennummer))

    @EventListener(BeforeDeleteMitarbeiter::class)
    fun on(event: BeforeDeleteMitarbeiter) {
        val referencedException = ReferencedException()
        val vertriebsmitarbeiterKunde = kundeRepository.findFirstByVertriebsmitarbeiterId(event.id)
        if (vertriebsmitarbeiterKunde != null) {
            referencedException.key = "mitarbeiter.kunde.vertriebsmitarbeiter.referenced"
            referencedException.addParam(vertriebsmitarbeiterKunde.kundennummer)
            throw referencedException
        }
    }

    fun getNextKundennummer(): String {
        if (kundeRepository.count() == 0L) {
            return String.format("%08d", 1)
        }

        val maxNummer = kundeRepository
            .findAll(Sort.by(Sort.Direction.DESC, "kundennummer"))
            .asSequence()
            .mapNotNull { kunde ->
                Regex("""(\d+)$""").find(kunde.kundennummer ?: "")?.groupValues?.get(1)?.toLongOrNull()
            }
            .maxOrNull() ?: 0L

        return String.format("%08d", maxNummer + 1)
    }

    fun getKundeByNachnameVornameGeburtsdatum(nachname: String,
                                              vorname: String,
                                              geburtsdatum: String): KundeDTO? {
            val kunde = kundeRepository.findByNachnameAndVornameAndGeburtsdatum(nachname,
                                                                    vorname,
                                                                    geburtsdatum)
            val kundeDTO = KundeDTO(null)
            if (kunde != null)
                return mapToDTO(kunde, kundeDTO)
            else
                return null
    }

}
