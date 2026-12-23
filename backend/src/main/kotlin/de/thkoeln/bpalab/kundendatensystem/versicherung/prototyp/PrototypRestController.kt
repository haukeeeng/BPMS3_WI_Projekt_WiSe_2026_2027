package de.thkoeln.bpalab.kundendatensystem.versicherung.prototyp

import de.thkoeln.bpalab.kundendatensystem.versicherung.model.VertragsStatus
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.KundeRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.MitarbeiterRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.VertragRepository
import io.camunda.client.CamundaClient
import org.slf4j.LoggerFactory
import org.springframework.beans.factory.annotation.Value
import org.springframework.boot.json.JsonParserFactory
import org.springframework.http.HttpHeaders
import org.springframework.http.HttpStatus
import org.springframework.http.MediaType
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.*
import org.springframework.web.multipart.MultipartFile
import tools.jackson.databind.json.JsonMapper
import java.math.BigDecimal
import java.net.URI
import java.net.http.HttpClient
import java.net.http.HttpRequest
import java.net.http.HttpResponse
import java.nio.charset.StandardCharsets
import java.time.Duration
import java.time.Instant
import java.time.LocalDate
import java.util.Base64

class PrototypAntragRequest {
    // Kunden-Stammdaten
    var vorname: String? = null
    var nachname: String? = null
    var bestandskunde: Boolean? = null
    var kundennummer: String? = null
    var email: String? = null
    var geburtsdatum: String? = null
    var strasse: String? = null
    var hausnummer: String? = null
    var plz: String? = null
    var ort: String? = null
    var telefonnummer: String? = null
    var berufsgruppe: String? = null
    var iban: String? = null
    var bonitaetsScore: Int? = null

    // Vertragsdetails (01_NeuesForm1.0.form)
    var sparte: String? = null
    var tarifKatalogId: Long? = null
    var tarifName: String? = null
    var tarifvariante: String? = null
    var mitarbeiter: String? = null
    var zahlungsweise: String? = null
    var selbstbeteiligung: Double? = null
    var versicherungsbeginn: String? = null

    // Angaben zur Gesundheit (Zahnzusatz & Pflegezusatz)
    var koerpergroesseCm: Int? = null
    var koerpergewichtKg: Double? = null
    var raucher: Boolean? = null
    var vorerkrankungen: List<String>? = null
    var vorerkrankungenDetails: String? = null
    var ambulanteStationaereBehandlungen: String? = null
    var behandlungenDetails: String? = null
    var medikamenteUndHilfsmittel: Boolean? = null
    var medikamenteHilfsmittelDetails: String? = null
    var geplanteEingriffe: Boolean? = null
    var geplanteEingriffeDetails: String? = null

    // Angaben zum Zahnzusatz
    var fehlendeZaehneAnzahl: Int? = null
    var vorhandenerZahnersatzAnzahl: Int? = null
    var zahnersatzErneuerungsbeduerftig: Boolean? = null
    var angerateneBehandlungen: Boolean? = null
    var angerateneBehandlungenDetails: String? = null
    var zahnfehlstellungenVorhanden: Boolean? = null
    var kieferorthopaedieGeplant: Boolean? = null
    var laufendeBehandlung: Boolean? = null
    var gewuenschterErstattungssatzProzent: String? = null
    var knirscherschieneVerordnet: Boolean? = null
    var parodontoseBehandlung: Boolean? = null

    // Angaben zum Pflegezusatz
    var pflegegradStatus: String? = null
    var einschraenkungenAlltag: Boolean? = null
    var einschraenkungenDetails: String? = null
    var schwerbehindertenausweis: Boolean? = null
    var fruehererAntragAbgelehnt: Boolean? = null
    var vorversicherungPflegeVorhanden: Boolean? = null
    var versorgungsart: String? = null
    var gewuenschteMonatsrente: Double? = null
    var gewuenschterTagessatz: Double? = null
    var dynamikAktiv: Boolean? = null

    // Angaben zur Hausratversicherung
    var wohnflaecheQm: Int? = null
    var gebaeudeart: String? = null
    var bauartklasse: String? = null
    var wohnungslage: String? = null
    var sicherheitsstandard: String? = null
    var vorschaedenAnzahl: Int? = null
    var vorschaedenArt: String? = null
    var fahrraddiebstahlAktiv: Boolean? = null
    var fahrraddiebstahlSumme: Double? = null
    var elementarschaedenAktiv: Boolean? = null
    var glasbruchAktiv: Boolean? = null

    // Angaben zur KFZ-Versicherung
    var fin: String? = null
    var kennzeichen: String? = null
    var hsn: String? = null
    var tsn: String? = null
    var marke: String? = null
    var modell: String? = null
    var antriebsart: String? = null
    var leistungKw: Int? = null
    var fahrzeugwert: Double? = null
    var erstzulassung: String? = null
    var jahreskilometer: Int? = null
    var stellplatz: String? = null
    var juengsterFahrerGeburtsdatum: String? = null
    var sfKlasseHaftpflicht: String? = null
    var sfKlasseVollkasko: String? = null

    // Angaben zur Privathaftpflichtversicherung
    var tarifart: String? = null
    var vorversichererSchadenfrei: Boolean? = null
    var vorversicherungGekuendigt: Boolean? = null
    var vorschadenAnzahl: Int? = null
    var vorschaedenHoehe: Double? = null
    var kleintiereVorhanden: Boolean? = null
    var ehrenamtAktiv: Boolean? = null
    var immobilienbesitz: Boolean? = null

    // Add-on: SCHUFA / Bonitätsnachweis
    var schufaDokumentName: String? = null
    var schufaAusstellungsdatum: String? = null
    var schufaNegativmerkmale: String? = null
    var schufaKorrekturHinweis: String? = null
    var bonitaetPdfVorname: String? = null
    var bonitaetPdfNachname: String? = null
    var bonitaetPdfGeburtsdatum: String? = null
}

class PrototypTaskCompleteRequest {
    var processInstanceKey: Long? = null
    var elementId: String? = null
    var genehmigungErteilt: Boolean? = null
    var ablehnungsgrund: String? = null
    var pruefnotiz: String? = null
    var kuendigungsgrund: String? = null
}

class PrototypKuendigungRequest {
    var aktion: String? = null
    var kuendigungsgrund: String? = null
}

class PrototypSupportRequest {
    var kategorie: String? = null
    var vertragId: String? = null
    var kundenName: String? = null
    var kundenEmail: String? = null
    var nachricht: String? = null
}

@RestController
@RequestMapping("/api/prototyp")
@CrossOrigin(origins = ["http://localhost:3000", "http://localhost:3001", "http://localhost:5173"])
class PrototypRestController(
    private val camundaClient: CamundaClient,
    private val seeder: PrototypDataSeeder,
    private val kundeRepo: KundeRepository,
    private val mitarbeiterRepo: MitarbeiterRepository,
    private val vertragRepo: VertragRepository,
    private val tarifKatalogRepo: PrototypTarifKatalogRepository,
    private val fahrzeugRepo: PrototypFahrzeugRepository,
    private val detailsRepo: PrototypVertragDetailsRepository,
    private val mailLogRepo: PrototypMailLogRepository,
    private val pdfAndSchufaService: PrototypPdfAndSchufaService,
    private val mailService: PrototypMailService,
    private val jsonMapper: JsonMapper,
    @Value("\${camunda.client.rest-address:http://localhost:8080}")
    private val camundaRestAddress: String,
    @Value("\${camunda.client.auth.username:demo}")
    private val camundaUser: String,
    @Value("\${camunda.client.auth.password:demo}")
    private val camundaPass: String
) {
    private val logger = LoggerFactory.getLogger(PrototypRestController::class.java)
    private val httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build()

    @GetMapping("/stammdaten")
    fun getStammdaten(): ResponseEntity<Map<String, Any>> {
        seeder.seedStammdaten()
        val camundaUp = runCatching {
            camundaClient.newTopologyRequest().send().join()
            true
        }.getOrDefault(false)

        val kunden = kundeRepo.findAll().map { k ->
            mapOf(
                "kundennummer" to k.kundennummer,
                "vorname" to k.vorname,
                "nachname" to k.nachname,
                "geburtsdatum" to k.geburtsdatum,
                "email" to k.email,
                "strasse" to k.strasse,
                "hausnummer" to k.hausnummer,
                "plz" to k.plz,
                "ort" to k.ort,
                "berufsgruppe" to k.berufsgruppe,
                "iban" to k.iban,
                "bonitaetsScore" to k.bonitaetsScore,
                "loeschvermerk" to (k.loeschvermerk ?: false)
            )
        }
        val mitarbeiter = mitarbeiterRepo.findAll().map { m ->
            mapOf(
                "id" to m.id,
                "label" to "${m.vorname} ${m.nachname}",
                "email" to m.email
            )
        }
        return ResponseEntity.ok(
            mapOf(
                "camundaConnected" to camundaUp,
                "processId" to "BPMS_3_final_prototyp_edit",
                "tarife" to tarifKatalogRepo.findAll(),
                "fahrzeuge" to fahrzeugRepo.findAll(),
                "mitarbeiter" to mitarbeiter,
                "bestandskunden" to kunden
            )
        )
    }

    @PostMapping("/camunda/deploy")
    fun deployCamunda(): ResponseEntity<Map<String, Any>> {
        val deployed = seeder.deployCamundaResources()
        return ResponseEntity.ok(mapOf("deployedCount" to deployed.size, "files" to deployed))
    }

    @PostMapping("/dokument/schufa", consumes = [MediaType.MULTIPART_FORM_DATA_VALUE])
    fun uploadSchufa(@RequestParam("file") file: MultipartFile): ResponseEntity<PrototypSchufaResult> {
        return ResponseEntity.ok(pdfAndSchufaService.parseSchufaUpload(file))
    }

    @PostMapping("/antrag/start")
    fun starteAntrag(@RequestBody req: PrototypAntragRequest): ResponseEntity<Any> {
        val vorname = req.vorname?.trim().orEmpty()
        val nachname = req.nachname?.trim().orEmpty()
        val geburtsdatum = req.geburtsdatum?.trim().orEmpty()
        val sparte = req.sparte?.trim().orEmpty()

        if (vorname.isBlank() || nachname.isBlank() || geburtsdatum.isBlank() || sparte.isBlank()) {
            return ResponseEntity.badRequest().body(
                mapOf("error" to "Bitte Vorname, Nachname, Geburtsdatum und Versicherungssparte ausfüllen.")
            )
        }

        // Identity mismatch check bei hochgeladenem SCHUFA-PDF
        var abweichungHinweis: String? = null
        if (!req.bonitaetPdfVorname.isNullOrBlank() && !req.bonitaetPdfNachname.isNullOrBlank()) {
            if (!req.bonitaetPdfVorname.equals(vorname, ignoreCase = true) ||
                !req.bonitaetPdfNachname.equals(nachname, ignoreCase = true)
            ) {
                abweichungHinweis = "Namensabweichung zwischen Antrag ($vorname $nachname) und SCHUFA-Nachweis (${req.bonitaetPdfVorname} ${req.bonitaetPdfNachname})."
            }
        }
        if (!req.bonitaetPdfGeburtsdatum.isNullOrBlank() && req.bonitaetPdfGeburtsdatum != geburtsdatum) {
            val msg = "Geburtsdatum im Antrag ($geburtsdatum) weicht vom SCHUFA-Nachweis (${req.bonitaetPdfGeburtsdatum}) ab."
            abweichungHinweis = if (abweichungHinweis == null) msg else "$abweichungHinweis $msg"
        }
        val manuellePruefung = abweichungHinweis != null || !req.schufaKorrekturHinweis.isNullOrBlank()

        val score = (req.bonitaetsScore ?: 82).coerceIn(0, 100)
        val effectiveVorschaeden = req.vorschaedenAnzahl ?: req.vorschadenAnzahl ?: 0
        val vorerkrankungenListe = req.vorerkrankungen ?: emptyList()

        val vars = HashMap<String, Any?>()
        vars["vorname"] = vorname
        vars["nachname"] = nachname
        vars["bestandskunde"] = req.bestandskunde ?: false
        vars["kundennummer"] = req.kundennummer?.trim().orEmpty()
        vars["email"] = req.email?.trim().orEmpty()
        vars["geburtsdatum"] = geburtsdatum
        vars["strasse"] = req.strasse?.trim().orEmpty()
        vars["hausnummer"] = req.hausnummer?.trim().orEmpty()
        vars["plz"] = req.plz?.trim().orEmpty()
        vars["ort"] = req.ort?.trim().orEmpty()
        vars["telefonnummer"] = req.telefonnummer?.trim().orEmpty()
        vars["berufsgruppe"] = req.berufsgruppe?.trim().orEmpty()
        vars["iban"] = req.iban?.trim().orEmpty()
        vars["bonitaetsScore"] = score

        vars["sparte"] = sparte
        vars["tarifKatalogId"] = req.tarifKatalogId
        vars["tarifName"] = req.tarifName ?: sparte
        vars["tarifvariante"] = req.tarifvariante ?: "komfort"
        vars["mitarbeiter"] = req.mitarbeiter ?: ""
        vars["zahlungsweise"] = (req.zahlungsweise ?: "MONATLICH").uppercase()
        vars["selbstbeteiligung"] = req.selbstbeteiligung ?: 0.0
        vars["versicherungsbeginn"] = req.versicherungsbeginn ?: LocalDate.now().plusDays(1).toString()

        // Gesundheit
        vars["koerpergroesseCm"] = req.koerpergroesseCm
        vars["koerpergewichtKg"] = req.koerpergewichtKg
        vars["gewichtKg"] = req.koerpergewichtKg
        vars["raucher"] = req.raucher ?: false
        vars["vorerkrankungen"] = vorerkrankungenListe
        vars["vorerkrankungenDetails"] = req.vorerkrankungenDetails.orEmpty()
        vars["ambulanteStationaereBehandlungen"] = req.ambulanteStationaereBehandlungen ?: "keine"
        vars["behandlungenDetails"] = req.behandlungenDetails.orEmpty()
        vars["medikamenteUndHilfsmittel"] = req.medikamenteUndHilfsmittel ?: false
        vars["medikamenteHilfsmittelDetails"] = req.medikamenteHilfsmittelDetails.orEmpty()
        vars["geplanteEingriffe"] = req.geplanteEingriffe ?: false
        vars["geplanteEingriffeDetails"] = req.geplanteEingriffeDetails.orEmpty()

        // Zahnzusatz
        vars["fehlendeZaehneAnzahl"] = req.fehlendeZaehneAnzahl ?: 0
        vars["vorhandenerZahnersatzAnzahl"] = req.vorhandenerZahnersatzAnzahl ?: 0
        vars["zahnersatzErneuerungsbeduerftig"] = req.zahnersatzErneuerungsbeduerftig ?: false
        vars["angerateneBehandlungen"] = req.angerateneBehandlungen ?: false
        vars["angerateneBehandlungenDetails"] = req.angerateneBehandlungenDetails.orEmpty()
        vars["zahnfehlstellungenVorhanden"] = req.zahnfehlstellungenVorhanden ?: false
        vars["kieferorthopaedieGeplant"] = req.kieferorthopaedieGeplant ?: false
        vars["laufendeBehandlung"] = req.laufendeBehandlung ?: false
        vars["gewuenschterErstattungssatzProzent"] = req.gewuenschterErstattungssatzProzent ?: "80"
        vars["knirscherschieneVerordnet"] = req.knirscherschieneVerordnet ?: false
        vars["parodontoseBehandlung"] = req.parodontoseBehandlung ?: false

        // Pflegezusatz
        vars["pflegegradStatus"] = req.pflegegradStatus ?: "KEINER"
        vars["einschraenkungenAlltag"] = req.einschraenkungenAlltag ?: false
        vars["einschraenkungenDetails"] = req.einschraenkungenDetails.orEmpty()
        vars["schwerbehindertenausweis"] = req.schwerbehindertenausweis ?: false
        vars["fruehererAntragAbgelehnt"] = req.fruehererAntragAbgelehnt ?: false
        vars["vorversicherungPflegeVorhanden"] = req.vorversicherungPflegeVorhanden ?: false
        vars["versorgungsart"] = req.versorgungsart ?: "AMBULANT_UND_STATIONAER"
        vars["gewuenschteMonatsrente"] = req.gewuenschteMonatsrente ?: 1000.0
        vars["gewuenschterTagessatz"] = req.gewuenschterTagessatz ?: 40.0
        vars["dynamikAktiv"] = req.dynamikAktiv ?: false

        // Hausrat
        vars["wohnflaecheQm"] = req.wohnflaecheQm ?: 75
        vars["gebaeudeart"] = req.gebaeudeart ?: "MEHRFAMILIENHAUS"
        vars["bauartklasse"] = req.bauartklasse ?: "MASSIVBAUWEISE"
        vars["wohnungslage"] = req.wohnungslage ?: "OBERE_ETAGEN"
        vars["sicherheitsstandard"] = req.sicherheitsstandard ?: "KEINER"
        vars["vorschaedenAnzahl"] = effectiveVorschaeden
        vars["vorschadenAnzahl"] = effectiveVorschaeden
        vars["vorschaedenArt"] = req.vorschaedenArt.orEmpty()
        vars["fahrraddiebstahlAktiv"] = req.fahrraddiebstahlAktiv ?: false
        vars["fahrraddiebstahlSumme"] = if (req.fahrraddiebstahlAktiv == true) (req.fahrraddiebstahlSumme ?: 0.0) else 0.0
        vars["elementarschaedenAktiv"] = req.elementarschaedenAktiv ?: false
        vars["glasbruchAktiv"] = req.glasbruchAktiv ?: false

        // KFZ
        vars["fin"] = req.fin.orEmpty()
        vars["kennzeichen"] = req.kennzeichen.orEmpty()
        vars["hsn"] = req.hsn.orEmpty()
        vars["tsn"] = req.tsn.orEmpty()
        vars["marke"] = req.marke.orEmpty()
        vars["modell"] = req.modell.orEmpty()
        vars["antriebsart"] = req.antriebsart ?: "VERBRENNER"
        vars["leistungKw"] = req.leistungKw ?: 100
        vars["fahrzeugwert"] = req.fahrzeugwert ?: 25000.0
        vars["erstzulassung"] = req.erstzulassung ?: "2022-01-01"
        vars["jahreskilometer"] = req.jahreskilometer ?: 12000
        vars["stellplatz"] = req.stellplatz ?: "EINZELGARAGE"
        val fahrerDate = req.juengsterFahrerGeburtsdatum?.trim()?.ifBlank { geburtsdatum } ?: geburtsdatum
        vars["juengsterFahrerGeburtsdatum"] = fahrerDate
        vars["juengsterFahrer_Date"] = fahrerDate
        vars["sfKlasseHaftpflicht"] = req.sfKlasseHaftpflicht ?: "SF5"
        vars["sfKlasseVollkasko"] = req.sfKlasseVollkasko ?: "SF5"

        // Privathaftpflicht
        vars["tarifart"] = req.tarifart ?: "SINGLE"
        vars["vorversichererSchadenfrei"] = req.vorversichererSchadenfrei ?: true
        vars["vorversicherungGekuendigt"] = req.vorversicherungGekuendigt ?: false
        vars["vorschaedenHoehe"] = req.vorschaedenHoehe ?: 0.0
        vars["vorschadenHoehe"] = req.vorschaedenHoehe ?: 0.0
        vars["kleintiereVorhanden"] = req.kleintiereVorhanden ?: false
        vars["ehrenamtAktiv"] = req.ehrenamtAktiv ?: false
        vars["immobilienbesitz"] = req.immobilienbesitz ?: false

        // SCHUFA / Manuelle Prüfung
        vars["manuellePruefungErforderlich"] = manuellePruefung
        vars["schufaDokumentName"] = req.schufaDokumentName
        vars["schufaAusstellungsdatum"] = req.schufaAusstellungsdatum
        vars["schufaNegativmerkmale"] = req.schufaNegativmerkmale
        vars["schufaKorrekturHinweis"] = req.schufaKorrekturHinweis
        vars["bonitaetAbweichungHinweis"] = abweichungHinweis

        return try {
            val instance = try {
                camundaClient.newCreateInstanceCommand()
                    .bpmnProcessId("BPMS_3_final_prototyp_edit")
                    .latestVersion()
                    .variables(vars)
                    .send()
                    .join()
            } catch (firstErr: Exception) {
                logger.info("Deploye Prototyp-Ressourcen nach und wiederhole Prozessstart...")
                seeder.deployCamundaResources()
                camundaClient.newCreateInstanceCommand()
                    .bpmnProcessId("BPMS_3_final_prototyp_edit")
                    .latestVersion()
                    .variables(vars)
                    .send()
                    .join()
            }

            val pKey = instance.processInstanceKey
            val katalog = req.tarifKatalogId?.let { tarifKatalogRepo.findById(it).orElse(null) }
                ?: tarifKatalogRepo.findAllBySparteKeyIgnoreCaseOrderByBasisJahrespraemieAsc(sparte).firstOrNull()

            val det = detailsRepo.findByProcessInstanceKey(pKey) ?: PrototypVertragDetails().apply {
                processInstanceKey = pKey
                createdAt = Instant.now().toString()
            }
            det.vorname = vorname
            det.nachname = nachname
            det.geburtsdatum = geburtsdatum
            det.alterJahre = calculateAgeYears(geburtsdatum)
            det.email = req.email?.trim()
            det.telefonnummer = req.telefonnummer?.trim()
            det.strasse = req.strasse?.trim()
            det.hausnummer = req.hausnummer?.trim()
            det.plz = req.plz?.trim()
            det.ort = req.ort?.trim()
            det.berufsgruppe = req.berufsgruppe?.trim()
            det.iban = req.iban?.trim()
            det.sparte = sparte
            det.sparteLabel = katalog?.sparteLabel ?: sparte
            det.tarifKatalogId = katalog?.id
            det.tarifName = katalog?.tarifName ?: req.tarifName ?: sparte
            det.tarifvariante = req.tarifvariante ?: katalog?.tarifvariante ?: "komfort"
            det.zahlungsweise = (req.zahlungsweise ?: "MONATLICH").uppercase()
            det.selbstbeteiligung = BigDecimal.valueOf(req.selbstbeteiligung ?: 0.0)
            det.versicherungsbeginn = vars["versicherungsbeginn"]?.toString()
            det.bonitaetsScore = score
            det.schufaDokumentName = req.schufaDokumentName
            det.schufaAusstellungsdatum = req.schufaAusstellungsdatum
            det.schufaNegativmerkmale = req.schufaNegativmerkmale
            det.schufaKorrekturHinweis = req.schufaKorrekturHinweis
            det.bonitaetAbweichungHinweis = abweichungHinweis
            det.manuellePruefungErforderlich = manuellePruefung
            det.fachdatenJson = runCatching { jsonMapper.writeValueAsString(req) }.getOrNull()
            if (det.vertragsstatus == null) det.vertragsstatus = "IN_PRUEFUNG"
            if (det.aktuellerBpmnSchritt == null) det.aktuellerBpmnSchritt = "ANTRAG_GESTARTET"
            det.updatedAt = Instant.now().toString()
            detailsRepo.save(det)

            mailService.sendMail(
                vertragId = det.vertragId,
                processInstanceKey = pKey,
                empfaengerEmail = req.email,
                empfaengerName = "$vorname $nachname",
                betreff = "Eingangsbestätigung Ihres Versicherungsantrags (#$pKey)",
                kategorie = "EINGANG",
                inhaltText = "Guten Tag $vorname $nachname,\n\nwir haben Ihren Antrag in der Sparte ${det.sparteLabel} erhalten und prüfen ihn aktuell automatisiert über unsere Camunda-8-Entscheidungstabellen.\nSie können den Live-Status jederzeit im Portal verfolgen.\n\nFreundliche Grüße\nIhre Secure4You Versicherung"
            )

            ResponseEntity.ok(
                mapOf(
                    "processInstanceKey" to pKey,
                    "processId" to "BPMS_3_final_prototyp_edit",
                    "status" to (det.vertragsstatus ?: "EINGEGANGEN"),
                    "sparte" to sparte,
                    "sparteLabel" to det.sparteLabel
                )
            )
        } catch (ex: Exception) {
            logger.error("Fehler beim Starten von BPMS_3_final_prototyp_edit", ex)
            ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(
                mapOf("error" to "Camunda 8 ist nicht erreichbar oder Prozess konnte nicht gestartet werden: ${ex.message}")
            )
        }
    }

    @GetMapping("/status/{processInstanceKey}")
    fun getLiveStatus(@PathVariable processInstanceKey: Long): ResponseEntity<Any> {
        val det = detailsRepo.findByProcessInstanceKey(processInstanceKey)
            ?: return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(mapOf("error" to "Keine Prozessinstanz #$processInstanceKey gefunden."))

        val loeschvermerk = det.kundennummer?.let { kdnr ->
            kundeRepo.findById(kdnr).orElse(null)?.loeschvermerk
        } ?: false

        val openTasks = queryOpenCamundaUserTasks(processInstanceKey)
        val processState = queryCamundaProcessState(processInstanceKey) ?: when {
            openTasks.isNotEmpty() -> "ACTIVE"
            det.aktuellerBpmnSchritt == "VERTRAG_FINAL_AKTIVIERT" ||
                det.vertragsstatus == "ABGELEHNT" ||
                det.vertragsstatus == "DEAKTIVIERT" -> "COMPLETED"
            else -> "ACTIVE"
        }

        val widerrufTask = openTasks.firstOrNull { it["elementId"] == "Activity_0jkkech" }
        val genehmigungTask = openTasks.firstOrNull { it["elementId"] == "Activity_01d20g3" }

        val remainingWiderrufSec = if (widerrufTask != null && det.activatedAtEpochMs != null) {
            val elapsed = (System.currentTimeMillis() - det.activatedAtEpochMs!!) / 1000L
            (30L - elapsed).coerceAtLeast(0L)
        } else 0L

        return ResponseEntity.ok(
            mapOf(
                "details" to det,
                "processState" to processState,
                "loeschvermerkKunde" to loeschvermerk,
                "openTasks" to openTasks,
                "widerrufUserTaskKey" to widerrufTask?.get("userTaskKey"),
                "remainingWiderrufSeconds" to remainingWiderrufSec,
                "genehmigungUserTaskKey" to genehmigungTask?.get("userTaskKey")
            )
        )
    }

    @GetMapping("/vertraege")
    fun listVertraege(): ResponseEntity<List<Map<String, Any?>>> {
        val all = detailsRepo.findAllByOrderByIdDesc().map { det ->
            val loesch = det.kundennummer?.let { kundeRepo.findById(it).orElse(null)?.loeschvermerk } ?: false
            mapOf(
                "id" to det.id,
                "vertragsId" to (det.vertragId ?: det.id),
                "processInstanceKey" to det.processInstanceKey,
                "kundennummer" to det.kundennummer,
                "neukunde" to det.neukunde,
                "vorname" to det.vorname,
                "nachname" to det.nachname,
                "geburtsdatum" to det.geburtsdatum,
                "alterJahre" to det.alterJahre,
                "email" to det.email,
                "sparte" to det.sparte,
                "sparteLabel" to det.sparteLabel,
                "tarifName" to det.tarifName,
                "tarifvariante" to det.tarifvariante,
                "zahlungsweise" to det.zahlungsweise,
                "selbstbeteiligung" to det.selbstbeteiligung,
                "versicherungsbeginn" to det.versicherungsbeginn,
                "basisJahrespraemie" to det.basisJahrespraemie,
                "dmnZuschlagJahrEuro" to det.dmnZuschlagJahrEuro,
                "berechneteJahrespraemie" to det.berechneteJahrespraemie,
                "berechneteMonatspraemie" to det.berechneteMonatspraemie,
                "deckungssumme" to det.deckungssumme,
                "vertragsstatus" to (det.vertragsstatus ?: "IN_PRUEFUNG"),
                "aktuellerBpmnSchritt" to det.aktuellerBpmnSchritt,
                "bonitaetsScore" to det.bonitaetsScore,
                "schufaDokumentName" to det.schufaDokumentName,
                "schufaNegativmerkmale" to det.schufaNegativmerkmale,
                "schufaKorrekturHinweis" to det.schufaKorrekturHinweis,
                "bonitaetAbweichungHinweis" to det.bonitaetAbweichungHinweis,
                "manuellePruefungErforderlich" to det.manuellePruefungErforderlich,
                "ablehnungsgrund" to det.ablehnungsgrund,
                "pruefnotiz" to det.pruefnotiz,
                "kuendigungsgrund" to det.kuendigungsgrund,
                "fachdatenJson" to det.fachdatenJson,
                "loeschvermerkKunde" to loesch,
                "createdAt" to det.createdAt,
                "updatedAt" to det.updatedAt
            )
        }
        return ResponseEntity.ok(all)
    }

    @DeleteMapping("/vertraege")
    fun resetDemoVertraege(): ResponseEntity<Map<String, Any>> {
        val count = detailsRepo.count()
        detailsRepo.deleteAll()
        vertragRepo.deleteAll()
        mailLogRepo.deleteAll()
        return ResponseEntity.ok(mapOf("deletedCount" to count, "status" to "DELETED"))
    }

    @GetMapping("/vertraege/{id}/police.pdf", produces = [MediaType.APPLICATION_PDF_VALUE])
    fun downloadPolice(@PathVariable id: Long): ResponseEntity<ByteArray> {
        val det = detailsRepo.findByVertragId(id)
            ?: detailsRepo.findById(id).orElse(null)
            ?: return ResponseEntity.notFound().build()
        val pdf = pdfAndSchufaService.generatePolicyPdf(det)
        return ResponseEntity.ok()
            .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"Police-S4Y-${det.vertragId ?: det.id}.pdf\"")
            .contentType(MediaType.APPLICATION_PDF)
            .body(pdf)
    }

    @PostMapping("/vertraege/{id}/kuendigen")
    fun kuendigeOderBehalteVertrag(
        @PathVariable id: Long,
        @RequestBody req: PrototypKuendigungRequest
    ): ResponseEntity<Any> {
        val det = detailsRepo.findByVertragId(id)
            ?: detailsRepo.findById(id).orElse(null)
            ?: return ResponseEntity.status(HttpStatus.NOT_FOUND).body(mapOf("error" to "Vertrag #$id nicht gefunden."))

        val aktion = (req.aktion ?: "KUENDIGEN").trim().uppercase()
        val grund = req.kuendigungsgrund?.trim()?.ifBlank { "Kundenwunsch im Digitalen Postfach" } ?: "Kundenwunsch im Digitalen Postfach"

        val vars = mapOf(
            "vertragId" to (det.vertragId ?: det.id!!),
            "vertragIdBackup" to (det.vertragId ?: det.id!!),
            "kundennummer" to (det.kundennummer ?: ""),
            "aktion" to aktion,
            "kuendigungsgrund" to grund
        )

        val pKey = runCatching {
            camundaClient.newCreateInstanceCommand()
                .bpmnProcessId("BPA-C-Rueckgewinnung_prototyp")
                .latestVersion()
                .variables(vars)
                .send()
                .join()
                .processInstanceKey
        }.getOrElse {
            // Fallback direkt in DB falls Prozess nicht deployed
            if (aktion == "KUENDIGEN") {
                det.vertragsstatus = VertragsStatus.DEAKTIVIERT.name
                det.kuendigungsgrund = grund
                det.updatedAt = Instant.now().toString()
                detailsRepo.save(det)
                det.vertragId?.let { vId ->
                    vertragRepo.findById(vId).ifPresent { v ->
                        v.status = VertragsStatus.DEAKTIVIERT
                        vertragRepo.save(v)
                    }
                }
            } else {
                // 10% Treue-Rabatt gutschreiben
                det.berechneteJahrespraemie = det.berechneteJahrespraemie?.multiply(BigDecimal("0.90"))
                det.berechneteMonatspraemie = det.berechneteMonatspraemie?.multiply(BigDecimal("0.90"))
                det.pruefnotiz = "Rückgewinnungsangebot (10 % Treuerabatt) vom Kunden angenommen."
                det.updatedAt = Instant.now().toString()
                detailsRepo.save(det)
            }
            -1L
        }

        if (aktion == "BEHALTEN" && pKey > 0) {
            det.berechneteJahrespraemie = det.berechneteJahrespraemie?.multiply(BigDecimal("0.90"))
            det.berechneteMonatspraemie = det.berechneteMonatspraemie?.multiply(BigDecimal("0.90"))
            det.pruefnotiz = "Rückgewinnungsangebot (10 % Treuerabatt) über BPA-C-Rueckgewinnung angenommen."
            det.updatedAt = Instant.now().toString()
            detailsRepo.save(det)
            mailService.sendMail(
                vertragId = det.vertragId,
                processInstanceKey = pKey,
                empfaengerEmail = det.email,
                empfaengerName = "${det.vorname} ${det.nachname}",
                betreff = "Ihr 10 % Treue-Vorteil wurde aktiviert (Vertrag S4Y-${det.vertragId ?: det.id})",
                kategorie = "RUECKGEWINNUNG",
                inhaltText = "Guten Tag ${det.vorname} ${det.nachname},\n\nvielen Dank, dass Sie bei Secure4You bleiben! Ihr neuer reduzierter Zahlbeitrag wurde gespeichert."
            )
        }

        return ResponseEntity.ok(
            mapOf(
                "processInstanceKey" to pKey,
                "aktion" to aktion,
                "vertragsstatus" to (if (aktion == "KUENDIGEN") "DEAKTIVIERT" else "AKTIVIERT")
            )
        )
    }

    @GetMapping("/tasks")
    fun listOpenTasks(): ResponseEntity<List<Map<String, Any?>>> {
        val rawTasks = queryOpenCamundaUserTasks(null)
        val enriched = rawTasks.map { t ->
            val pKey = t["processInstanceKey"]?.toString()?.toLongOrNull()
            val det = pKey?.let { detailsRepo.findByProcessInstanceKey(it) }
            mapOf(
                "userTaskKey" to t["userTaskKey"],
                "elementId" to t["elementId"],
                "name" to t["name"],
                "state" to t["state"],
                "creationDate" to t["creationDate"],
                "processInstanceKey" to pKey,
                "details" to det
            )
        }
        return ResponseEntity.ok(enriched)
    }

    @PostMapping("/tasks/{userTaskKey}/complete")
    fun completeUserTask(
        @PathVariable userTaskKey: Long,
        @RequestBody req: PrototypTaskCompleteRequest
    ): ResponseEntity<Any> {
        val genehmigtStr = if (req.genehmigungErteilt == true) "true" else "false"
        val vars = mutableMapOf<String, Any>(
            "genehmigung_erteilt" to genehmigtStr
        )
        req.ablehnungsgrund?.trim()?.takeIf { it.isNotBlank() }?.let { vars["ablehnungsgrund"] = it }
        req.pruefnotiz?.trim()?.takeIf { it.isNotBlank() }?.let { vars["pruefnotiz"] = it }
        req.kuendigungsgrund?.trim()?.takeIf { it.isNotBlank() }?.let { vars["kuendigungsgrund"] = it }

        // Metadaten vorab in DB sichern, damit der folgende JobWorker sie sofort hat
        req.processInstanceKey?.let { pKey ->
            detailsRepo.findByProcessInstanceKey(pKey)?.let { det ->
                req.ablehnungsgrund?.trim()?.takeIf { it.isNotBlank() }?.let { det.ablehnungsgrund = it }
                req.pruefnotiz?.trim()?.takeIf { it.isNotBlank() }?.let { det.pruefnotiz = it }
                req.kuendigungsgrund?.trim()?.takeIf { it.isNotBlank() }?.let { det.kuendigungsgrund = it }
                det.updatedAt = Instant.now().toString()
                detailsRepo.save(det)
            }
        }

        val completedViaRest = completeTaskViaCamundaRest(userTaskKey, vars)
        if (!completedViaRest) {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY).body(
                mapOf("error" to "Camunda User-Task #$userTaskKey konnte nicht abgeschlossen werden (evtl. Frist bereits abgelaufen oder erledigt).")
            )
        }

        return ResponseEntity.ok(mapOf("completed" to true, "userTaskKey" to userTaskKey))
    }

    @GetMapping("/mails")
    fun listMails(): ResponseEntity<List<PrototypMailLog>> =
        ResponseEntity.ok(mailLogRepo.findAllByOrderByIdDesc())

    @PostMapping("/mails/{id}/read")
    fun markMailRead(@PathVariable id: Long): ResponseEntity<Map<String, Any>> {
        mailLogRepo.findById(id).ifPresent { m ->
            m.gelesen = true
            mailLogRepo.save(m)
        }
        return ResponseEntity.ok(mapOf("id" to id, "gelesen" to true))
    }

    @PostMapping("/support")
    fun startSupport(@RequestBody req: PrototypSupportRequest): ResponseEntity<Any> {
        val kat = req.kategorie?.trim().orEmpty()
        val name = req.kundenName?.trim().orEmpty()
        val email = req.kundenEmail?.trim().orEmpty()
        val msg = req.nachricht?.trim().orEmpty()
        if (kat.isBlank() || name.isBlank() || email.isBlank() || msg.isBlank()) {
            return ResponseEntity.badRequest().body(mapOf("error" to "Bitte alle Pflichtfelder ausfüllen."))
        }
        val pKey = runCatching {
            camundaClient.newCreateInstanceCommand()
                .bpmnProcessId("BPA-C-Support_prototyp")
                .latestVersion()
                .variables(
                    mapOf(
                        "kategorie" to kat,
                        "ticketKategorie" to kat,
                        "vertragId" to (req.vertragId ?: ""),
                        "kundenName" to name,
                        "kundenEmail" to email,
                        "nachricht" to msg
                    )
                )
                .send()
                .join()
                .processInstanceKey
        }.getOrDefault(System.currentTimeMillis())

        mailService.sendMail(
            vertragId = req.vertragId?.toLongOrNull(),
            processInstanceKey = pKey,
            empfaengerEmail = email,
            empfaengerName = name,
            betreff = "Support-Ticket #$pKey eingegangen: $kat",
            kategorie = "SUPPORT",
            inhaltText = "Guten Tag $name,\n\nwir haben Ihre Support-Anfrage (#$pKey) erhalten:\n„$msg“\nUnser Team bearbeitet Ihr Anliegen im Camunda-Support-Workflow."
        )
        return ResponseEntity.ok(mapOf("processInstanceKey" to pKey, "status" to "EINGEGANGEN"))
    }

    private fun basicAuthHeader(): String =
        "Basic " + Base64.getEncoder().encodeToString("$camundaUser:$camundaPass".toByteArray(StandardCharsets.UTF_8))

    private fun queryOpenCamundaUserTasks(filterProcessInstanceKey: Long?): List<Map<String, Any?>> {
        return runCatching {
            val filterJson = if (filterProcessInstanceKey != null) {
                """{"filter":{"state":"CREATED","processInstanceKey":$filterProcessInstanceKey}}"""
            } else {
                """{"filter":{"state":"CREATED"}}"""
            }
            val request = HttpRequest.newBuilder()
                .uri(URI.create("${camundaRestAddress.trimEnd('/')}/v2/user-tasks/search"))
                .timeout(Duration.ofSeconds(3))
                .header("Content-Type", "application/json")
                .header("Authorization", basicAuthHeader())
                .POST(HttpRequest.BodyPublishers.ofString(filterJson))
                .build()
            val resp = httpClient.send(request, HttpResponse.BodyHandlers.ofString())
            if (resp.statusCode() !in 200..299) return emptyList()
            val parsed = JsonParserFactory.getJsonParser().parseMap(resp.body())
            val items = parsed["items"] as? List<*> ?: return emptyList()
            items.mapNotNull { item ->
                val m = item as? Map<*, *> ?: return@mapNotNull null
                val elId = m["elementId"]?.toString()
                mapOf(
                    "userTaskKey" to (m["userTaskKey"] ?: m["key"]),
                    "elementId" to elId,
                    "name" to (m["name"] ?: when (elId) {
                        "Activity_01d20g3" -> "Genehmigung prüfen"
                        "Activity_0jkkech" -> "Vertrag kündigen (30s Widerrufsfenster)"
                        else -> elId
                    }),
                    "state" to m["state"],
                    "creationDate" to m["creationDate"],
                    "processInstanceKey" to m["processInstanceKey"]
                )
            }
        }.getOrElse { emptyList() }
    }

    private fun queryCamundaProcessState(processInstanceKey: Long): String? {
        return runCatching {
            val body = """{"filter":{"processInstanceKey":$processInstanceKey}}"""
            val request = HttpRequest.newBuilder()
                .uri(URI.create("${camundaRestAddress.trimEnd('/')}/v2/process-instances/search"))
                .timeout(Duration.ofSeconds(2))
                .header("Content-Type", "application/json")
                .header("Authorization", basicAuthHeader())
                .POST(HttpRequest.BodyPublishers.ofString(body))
                .build()
            val resp = httpClient.send(request, HttpResponse.BodyHandlers.ofString())
            if (resp.statusCode() !in 200..299) return null
            val parsed = JsonParserFactory.getJsonParser().parseMap(resp.body())
            val items = parsed["items"] as? List<*> ?: return null
            val first = items.firstOrNull() as? Map<*, *> ?: return null
            first["state"]?.toString()
        }.getOrNull()
    }

    private fun completeTaskViaCamundaRest(userTaskKey: Long, variables: Map<String, Any>): Boolean {
        val varsJson = jsonMapper.writeValueAsString(mapOf("variables" to variables))
        val request = HttpRequest.newBuilder()
            .uri(URI.create("${camundaRestAddress.trimEnd('/')}/v2/user-tasks/$userTaskKey/completion"))
            .timeout(Duration.ofSeconds(4))
            .header("Content-Type", "application/json")
            .header("Authorization", basicAuthHeader())
            .POST(HttpRequest.BodyPublishers.ofString(varsJson))
            .build()
        return runCatching {
            val resp = httpClient.send(request, HttpResponse.BodyHandlers.ofString())
            if (resp.statusCode() in 200..299) {
                true
            } else {
                logger.warn("UserTask completion returned HTTP {}: {}", resp.statusCode(), resp.body())
                false
            }
        }.getOrElse { err ->
            logger.warn("UserTask completion failed: {}", err.message)
            false
        }
    }
}
