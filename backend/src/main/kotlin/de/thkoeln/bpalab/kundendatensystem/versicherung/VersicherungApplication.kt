package de.thkoeln.bpalab.kundendatensystem.versicherung

import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Kunde
import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Mitarbeiter
import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Versicherungssparte
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.KundeRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.MitarbeiterRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.VersicherungssparteRepository
import org.slf4j.LoggerFactory
import org.springframework.boot.CommandLineRunner
import org.springframework.boot.autoconfigure.SpringBootApplication
import org.springframework.boot.runApplication


@SpringBootApplication
class VersicherungApplication(
    private val mitarbeiterRepository: MitarbeiterRepository,
    private val versicherungssparteRepository: VersicherungssparteRepository,
    private val kundeRepository: KundeRepository
) : CommandLineRunner {

    private val logger = LoggerFactory.getLogger(VersicherungApplication::class.java)

    override fun run(vararg args: String) {
        if (mitarbeiterRepository.count() == 0L) {
            val mitarbeiter = mitarbeiterRepository.save(
                Mitarbeiter().apply {
                    vorname = "Anna"
                    nachname = "Weber"
                    email = "anna.weber@secure4you.de"
                }
            )
            logger.info("Demo-Seed: Mitarbeiter erstellt (id={})", mitarbeiter.id)
        } else {
            logger.info("Demo-Seed: Mitarbeiter bereits vorhanden, übersprungen.")
        }

        if (versicherungssparteRepository.count() == 0L) {
            val gesundheit = versicherungssparteRepository.save(
                Versicherungssparte().apply {
                    name = "Gesundheit"
                    genehmigungspflichtig = false
                }
            )
            val sach = versicherungssparteRepository.save(
                Versicherungssparte().apply {
                    name = "Sach"
                    genehmigungspflichtig = false
                }
            )
            val kfz = versicherungssparteRepository.save(
                Versicherungssparte().apply {
                    name = "KFZ"
                    genehmigungspflichtig = true
                }
            )
            logger.info(
                "Demo-Seed: Versicherungssparten erstellt (Gesundheit={}, Sach={}, KFZ={})",
                gesundheit.id,
                sach.id,
                kfz.id
            )
        } else {
            logger.info("Demo-Seed: Versicherungssparten bereits vorhanden, übersprungen.")
        }

        if (kundeRepository.count() == 0L) {
            val vertriebsmitarbeiter = mitarbeiterRepository.findAll().firstOrNull()
            if (vertriebsmitarbeiter != null) {
                val kunde = kundeRepository.save(
                    Kunde().apply {
                        kundennummer = "00000001"
                        vorname = "Mara"
                        nachname = "Lindqvist"
                        geburtsdatum = "1991-04-12"
                        anschrift = "Rheinauhafen, Köln"
                        email = "mara.lindqvist@example.de"
                        loeschvermerk = false
                        this.vertriebsmitarbeiter = vertriebsmitarbeiter
                    }
                )
                logger.info(
                    "Demo-Seed: Bestandskundin erstellt (kundennummer={}, {} {})",
                    kunde.kundennummer,
                    kunde.vorname,
                    kunde.nachname
                )
            } else {
                logger.warn("Demo-Seed: Kein Mitarbeiter für Kunden-Verknüpfung gefunden.")
            }
        } else {
            logger.info("Demo-Seed: Kundendaten bereits vorhanden, übersprungen.")
        }
    }
}

fun main(args: Array<String>) {
    runApplication<VersicherungApplication>(*args)
}
