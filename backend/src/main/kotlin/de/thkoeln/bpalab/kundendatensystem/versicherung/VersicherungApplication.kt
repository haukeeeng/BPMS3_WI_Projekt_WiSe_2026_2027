package de.thkoeln.bpalab.kundendatensystem.versicherung

import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Kunde
import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Mitarbeiter
import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Tarif
import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Versicherungssparte
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.KundeRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.MitarbeiterRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.TarifRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.VersicherungssparteRepository
import org.slf4j.LoggerFactory
import org.springframework.boot.CommandLineRunner
import org.springframework.boot.autoconfigure.SpringBootApplication
import org.springframework.boot.runApplication
import java.math.BigDecimal

@SpringBootApplication
class VersicherungApplication(
    private val mitarbeiterRepository: MitarbeiterRepository,
    private val versicherungssparteRepository: VersicherungssparteRepository,
    private val tarifRepository: TarifRepository,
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
                    gesundheitspruefungErforderlich = true
                }
            )
            val sach = versicherungssparteRepository.save(
                Versicherungssparte().apply {
                    name = "Sach"
                    genehmigungspflichtig = false
                    gesundheitspruefungErforderlich = false
                }
            )
            val kfz = versicherungssparteRepository.save(
                Versicherungssparte().apply {
                    name = "KFZ"
                    genehmigungspflichtig = true
                    gesundheitspruefungErforderlich = false
                }
            )
            logger.info(
                "Demo-Seed: Versicherungssparten erstellt (Gesundheit={}, Sach={}, KFZ={})",
                gesundheit.id,
                sach.id,
                kfz.id
            )
        } else {
            val gesundheit = versicherungssparteRepository.findAll()
                .firstOrNull { it.name.equals("Gesundheit", ignoreCase = true) }
            if (gesundheit != null && gesundheit.gesundheitspruefungErforderlich != true) {
                gesundheit.gesundheitspruefungErforderlich = true
                versicherungssparteRepository.save(gesundheit)
            }
            logger.info("Demo-Seed: Versicherungssparten bereits vorhanden, übersprungen.")
        }

        if (tarifRepository.count() == 0L) {
            val gesundheit = versicherungssparteRepository.findAll()
                .firstOrNull { it.name.equals("Gesundheit", ignoreCase = true) }
            if (gesundheit != null) {
                val seedTarife = listOf(
                    TarifSeed("Zahnzusatz", "Basis", "14.90", "2500.00", "Basis-Schutz für Zahnbehandlung und Prophylaxe"),
                    TarifSeed("Zahnzusatz", "Komfort", "24.90", "5000.00", "Komfort-Schutz inkl. Zahnersatz und Inlays"),
                    TarifSeed("Zahnzusatz", "Premium", "39.90", "10000.00", "Rundum-Schutz für Zahnbehandlung, Zahnersatz und Kieferorthopädie"),
                    TarifSeed("Pflegezusatz", "Basis", "29.90", "1500.00", "Basis-Pflegetagegeld ab Pflegegrad 2"),
                    TarifSeed("Pflegezusatz", "Komfort", "49.90", "2500.00", "Komfort-Pflegetagegeld bei ambulanter und stationärer Pflege"),
                    TarifSeed("Pflegezusatz", "Premium", "74.90", "4000.00", "Premium-Pflegeschutz ab Pflegegrad 1 ohne Wartezeit")
                )
                seedTarife.forEach { entry ->
                    tarifRepository.save(
                        Tarif().apply {
                            tarifName = entry.name
                            tarifvariante = entry.variante
                            grundpraemieMonatlich = BigDecimal(entry.praemie)
                            deckungssumme = BigDecimal(entry.deckung)
                            beschreibung = entry.beschreibung
                            versicherungssparte = gesundheit
                        }
                    )
                }
                logger.info("Demo-Seed: {} Gesundheitstarife erstellt.", seedTarife.size)
            } else {
                logger.warn("Demo-Seed: Sparte 'Gesundheit' nicht gefunden – keine Tarife angelegt.")
            }
        } else {
            logger.info("Demo-Seed: Tarife bereits vorhanden, übersprungen.")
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
                        anschrift = "Rheinauhafen 1, 50678 Köln"
                        strasse = "Rheinauhafen"
                        hausnummer = "1"
                        plz = "50678"
                        ort = "Köln"
                        bonitaetsScore = 85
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

    private data class TarifSeed(
        val name: String,
        val variante: String,
        val praemie: String,
        val deckung: String,
        val beschreibung: String
    )
}

fun main(args: Array<String>) {
    runApplication<VersicherungApplication>(*args)
}
