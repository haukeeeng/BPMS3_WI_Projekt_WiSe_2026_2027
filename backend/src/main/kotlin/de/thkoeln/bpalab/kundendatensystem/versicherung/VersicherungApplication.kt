package de.thkoeln.bpalab.kundendatensystem.versicherung

import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Fahrzeug
import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Kunde
import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Mitarbeiter
import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Tarif
import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Versicherungssparte
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.KfzAntriebsart
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.FahrzeugRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.KundeRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.MitarbeiterRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.TarifRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.VersicherungssparteRepository
import org.slf4j.LoggerFactory
import org.springframework.boot.CommandLineRunner
import org.springframework.boot.autoconfigure.SpringBootApplication
import org.springframework.boot.runApplication
import java.math.BigDecimal
import java.time.LocalDate

@SpringBootApplication
class VersicherungApplication(
    private val mitarbeiterRepository: MitarbeiterRepository,
    private val versicherungssparteRepository: VersicherungssparteRepository,
    private val tarifRepository: TarifRepository,
    private val kundeRepository: KundeRepository,
    private val fahrzeugRepository: FahrzeugRepository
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

        val spartenMap = ensureSparten()
        ensureTarife(spartenMap)
        ensureFahrzeuge()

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

    private fun ensureSparten(): Map<String, Versicherungssparte> {
        val existing = versicherungssparteRepository.findAll().toMutableList()
        fun ensureOne(name: String, genehmigung: Boolean, gesundheit: Boolean): Versicherungssparte {
            val found = existing.firstOrNull { it.name.equals(name, ignoreCase = true) }
            if (found != null) {
                if (gesundheit && found.gesundheitspruefungErforderlich != true) {
                    found.gesundheitspruefungErforderlich = true
                    versicherungssparteRepository.save(found)
                }
                return found
            }
            val saved = versicherungssparteRepository.save(
                Versicherungssparte().apply {
                    this.name = name
                    this.genehmigungspflichtig = genehmigung
                    this.gesundheitspruefungErforderlich = gesundheit
                }
            )
            existing.add(saved)
            logger.info("Demo-Seed: Versicherungssparte '{}' erstellt (id={})", name, saved.id)
            return saved
        }
        return mapOf(
            "Gesundheit" to ensureOne("Gesundheit", genehmigung = false, gesundheit = true),
            "Sach" to ensureOne("Sach", genehmigung = false, gesundheit = false),
            "KFZ" to ensureOne("KFZ", genehmigung = true, gesundheit = false)
        )
    }

    private fun ensureTarife(spartenMap: Map<String, Versicherungssparte>) {
        val existing = tarifRepository.findAll()
        val existingKeys = existing.map { "${it.tarifName?.lowercase()}|${it.tarifvariante?.lowercase()}" }.toMutableSet()

        val seeds = listOf(
            // Bestehende Legacy-Tarife (Basis/Komfort/Premium) für Abwärtskompatibilität
            TarifSeed("Gesundheit", "Zahnzusatz", "Basis", "14.90", "178.80", "2500.00", "Basis-Schutz für Zahnbehandlung und Prophylaxe"),
            TarifSeed("Gesundheit", "Zahnzusatz", "Komfort", "24.90", "298.80", "5000.00", "Komfort-Schutz inkl. Zahnersatz und Inlays"),
            TarifSeed("Gesundheit", "Zahnzusatz", "Premium", "39.90", "478.80", "10000.00", "Rundum-Schutz für Zahnbehandlung, Zahnersatz und Kieferorthopädie"),
            TarifSeed("Gesundheit", "Pflegezusatz", "Basis", "29.90", "358.80", "1500.00", "Basis-Pflegetagegeld ab Pflegegrad 2"),
            TarifSeed("Gesundheit", "Pflegezusatz", "Komfort", "49.90", "598.80", "2500.00", "Komfort-Pflegetagegeld bei ambulanter und stationärer Pflege"),
            TarifSeed("Gesundheit", "Pflegezusatz", "Premium", "74.90", "898.80", "4000.00", "Premium-Pflegeschutz ab Pflegegrad 1 ohne Wartezeit"),
            // Neue 5-Sparten-Direkttarife (Zahn/Pflege ohne Basis/Komfort/Premium)
            TarifSeed("Gesundheit", "Zahnzusatz Direkt", "Standard", "15.00", "180.00", "6000.00", "Standard-Grundtarif (180 €/Jahr) zzgl. individuellem Risikozuschlag nach Erstattungssatz, Alter und Zahngesundheit."),
            TarifSeed("Gesundheit", "Pflegezusatz Direkt", "Standard", "26.67", "320.00", "30000.00", "Standard-Grundtarif (320 €/Jahr) zzgl. individuellem Risikozuschlag nach Versorgungsart, Alter, BMI und Gesundheit."),
            TarifSeed("Sach", "Hausrat Direkt", "Standard", "0.00", "0.00", "85000.00", "Hausratschutz nach Wohnfläche, Gebäudeart, Bauartklasse, Sicherheitsstandard und Zusatzbausteinen."),
            TarifSeed("Sach", "Privathaftpflicht Direkt", "Standard", "0.00", "0.00", "50000000.00", "Privathaftpflichtschutz (Single oder Paar & Familie) mit 50 Mio. € Pauschaldeckung."),
            TarifSeed("KFZ", "KFZ-Haftpflicht", "KFZ_HAFTPFLICHT", "0.00", "0.00", "100000000.00", "Gesetzlicher KFZ-Haftpflichtschutz (Fahrzeug-Grundbeitrag zzgl. individuellem Tarifmerkmal)."),
            TarifSeed("KFZ", "KFZ-Teilkasko", "KFZ_TEILKASKO", "0.00", "0.00", "100000000.00", "Teilkaskoschutz inkl. Glasbruch, Diebstahl, Sturm- und Wildschäden."),
            TarifSeed("KFZ", "KFZ-Vollkasko", "KFZ_VOLLKASKO", "0.00", "0.00", "100000000.00", "Vollkaskoschutz inkl. Teilkasko, selbstverschuldeter Unfallschäden und Vandalismus.")
        )

        var created = 0
        seeds.forEach { entry ->
            val key = "${entry.name.lowercase()}|${entry.variante.lowercase()}"
            val sparte = spartenMap[entry.sparte] ?: return@forEach
            if (key !in existingKeys) {
                tarifRepository.save(
                    Tarif().apply {
                        tarifName = entry.name
                        tarifvariante = entry.variante
                        grundpraemieMonatlich = BigDecimal(entry.monatlich)
                        basisJahrespraemie = BigDecimal(entry.jaehrlich)
                        deckungssumme = BigDecimal(entry.deckung)
                        beschreibung = entry.beschreibung
                        versicherungssparte = sparte
                    }
                )
                existingKeys.add(key)
                created++
            }
        }
        if (created > 0) {
            logger.info("Demo-Seed: {} Tarife idempotent ergänzt.", created)
        }
    }

    private fun ensureFahrzeuge() {
        val cars = listOf(
            FahrzeugSeed("WVWZZZED5PW104921", "0603", "CKV", "Volkswagen", "ID.4 Pro", KfzAntriebsart.ELEKTRO, 150, "44900.00", "2024-03-15", "420.00"),
            FahrzeugSeed("WBA51FJ090CM88210", "0005", "CWD", "BMW", "320d Touring", KfzAntriebsart.DIESEL, 140, "49500.00", "2023-06-20", "540.00"),
            FahrzeugSeed("VNKKBAC320A219834", "5013", "AOM", "Toyota", "Yaris Hybrid", KfzAntriebsart.HYBRID, 85, "24800.00", "2024-01-10", "330.00"),
            FahrzeugSeed("WAUZZZF49NA045612", "0588", "BNO", "Audi", "A4 Avant 40 TFSI", KfzAntriebsart.BENZIN, 150, "46200.00", "2022-11-04", "510.00"),
            FahrzeugSeed("LRW3E7FA4PC773190", "1480", "AAQ", "Tesla", "Model 3", KfzAntriebsart.ELEKTRO, 208, "42990.00", "2024-05-02", "590.00"),
            FahrzeugSeed("VXKUPHNK6N4189023", "1889", "ABU", "Opel", "Corsa 1.2", KfzAntriebsart.BENZIN, 74, "19400.00", "2023-02-18", "295.00")
        )
        var created = 0
        cars.forEach { c ->
            if (!fahrzeugRepository.existsById(c.fin)) {
                fahrzeugRepository.save(
                    Fahrzeug().apply {
                        fin = c.fin
                        hsn = c.hsn
                        tsn = c.tsn
                        marke = c.marke
                        modell = c.modell
                        antriebsart = c.antriebsart
                        leistungKw = c.leistungKw
                        fahrzeugwert = BigDecimal(c.fahrzeugwert)
                        erstzulassung = LocalDate.parse(c.erstzulassung)
                        basisJahrespreis = BigDecimal(c.basisJahrespreis)
                    }
                )
                created++
            }
        }
        if (created > 0) {
            logger.info("Demo-Seed: {} Demo-Fahrzeuge erstellt.", created)
        }
    }

    private data class TarifSeed(
        val sparte: String,
        val name: String,
        val variante: String,
        val monatlich: String,
        val jaehrlich: String,
        val deckung: String,
        val beschreibung: String
    )

    private data class FahrzeugSeed(
        val fin: String,
        val hsn: String,
        val tsn: String,
        val marke: String,
        val modell: String,
        val antriebsart: KfzAntriebsart,
        val leistungKw: Int,
        val fahrzeugwert: String,
        val erstzulassung: String,
        val basisJahrespreis: String
    )
}

fun main(args: Array<String>) {
    runApplication<VersicherungApplication>(*args)
}
