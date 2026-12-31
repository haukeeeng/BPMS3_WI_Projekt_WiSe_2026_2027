package de.thkoeln.bpalab.kundendatensystem.versicherung.api

import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Tarif
import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Versicherungssparte
import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Vertrag
import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Fahrzeug
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.*
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.FahrzeugRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.TarifRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.VersicherungssparteRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.VertragRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.*
import de.thkoeln.bpalab.kundendatensystem.versicherung.util.NotFoundException
import io.camunda.client.CamundaClient
import org.slf4j.LoggerFactory
import org.springframework.beans.factory.annotation.Value
import org.springframework.boot.json.JsonParserFactory
import org.springframework.data.domain.Sort
import org.springframework.http.HttpHeaders
import org.springframework.http.HttpStatus
import org.springframework.http.MediaType
import org.springframework.http.ResponseEntity
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.bind.annotation.*
import org.springframework.web.multipart.MaxUploadSizeExceededException
import org.springframework.web.multipart.MultipartFile
import tools.jackson.databind.json.JsonMapper
import java.math.BigDecimal
import java.math.RoundingMode
import java.net.URI
import java.net.http.HttpClient
import java.net.http.HttpRequest
import java.net.http.HttpResponse
import java.nio.charset.StandardCharsets
import java.time.Duration
import java.time.Instant
import java.time.LocalDate
import java.time.Period
import java.time.format.DateTimeFormatter
import java.time.format.DateTimeParseException
import java.util.Base64
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap

class AntragRequest {
    var vorname: String? = null
    var nachname: String? = null
    var geburtsdatum: String? = null
    var sparte: String? = null
    var mitarbeiter: String? = null
    // Optionale Kunden-Stammdaten
    var bestandskunde: Boolean? = null
    var kundennummer: String? = null
    var email: String? = null
    var telefonnummer: String? = null
    var strasse: String? = null
    var hausnummer: String? = null
    var plz: String? = null
    var ort: String? = null
    var anschrift: String? = null
    var berufsgruppe: String? = null
    var iban: String? = null
    var bonitaetsScore: Int? = null
    // Optionale Vertrags- / Tarifdetails
    var tarifID: Long? = null
    var tarifName: String? = null
    var tarifvariante: String? = null
    var zahlungsweise: String? = null
    var selbstbeteiligung: Double? = null
    var versicherungsbeginn: String? = null
    // Optionale Gesundheitsangaben (Boolean oder List<String> kompatibel)
    var koerpergroesseCm: Int? = null
    var koerpergewichtKg: Double? = null
    var gewichtKg: Double? = null
    var raucher: Boolean? = null
    var vorerkrankungen: Any? = null
    var vorerkrankungenListe: List<String>? = null
    var vorerkrankungenDetails: String? = null
    var ambulanteStationaereBehandlungen: String? = null
    var behandlungenDetails: String? = null
    var medikamenteUndHilfsmittel: Boolean? = null
    var medikamenteHilfsmittelDetails: String? = null
    var geplanteEingriffe: Boolean? = null
    var geplanteEingriffeDetails: String? = null
    // Zahnzusatz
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
    // Pflegezusatz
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
    // KFZ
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
    // Hausrat
    var wohnflaecheQm: Int? = null
    var gebaeudeart: String? = null
    var bauartklasse: String? = null
    var wohnungslage: String? = null
    var sicherheitsstandard: String? = null
    var vorschaedenAnzahl: Int? = null
    var vorschadenAnzahl: Int? = null
    var vorschaedenArt: String? = null
    var fahrraddiebstahlAktiv: Boolean? = null
    var fahrraddiebstahlSumme: Double? = null
    var elementarschaedenAktiv: Boolean? = null
    var glasbruchAktiv: Boolean? = null
    // Privathaftpflicht
    var tarifart: String? = null
    var vorversichererSchadenfrei: Boolean? = null
    var vorversicherungGekuendigt: Boolean? = null
    var vorschaedenHoehe: Double? = null
    var kleintiereVorhanden: Boolean? = null
    var ehrenamtAktiv: Boolean? = null
    var immobilienbesitz: Boolean? = null
    // Optionale Bonitätsnachweis-Felder
    var schufaKorrekturHinweis: String? = null
    var schufaAusstellungsdatum: String? = null
    var schufaNegativmerkmale: String? = null
    var schufaDokumentName: String? = null
    var bonitaetNachweisToken: String? = null
    var bonitaetPdfVorname: String? = null
    var bonitaetPdfNachname: String? = null
    var bonitaetPdfGeburtsdatum: String? = null
    var bonitaetDokumentName: String? = null
}

class WiderrufRequest {
    var kuendigungsgrund: String? = null
}

data class AntragResponse(
    val processInstanceKey: Long,
    val status: String,
    val processId: String? = null,
    val sparteId: Long? = null,
    val sparteKey: String? = null,
    val sparteName: String? = null,
    val tarifId: Long? = null,
    val tarifName: String? = null,
    val tarifvariante: String? = null,
    val alter: Int? = null
)

data class AntragErrorResponse(
    val error: String,
    val message: String = error
)

data class AntragLiveStatusResponse(
    val processInstanceKey: Long,
    val processState: String,
    val hasIncident: Boolean = false,
    val startDate: String? = null,
    val endDate: String? = null,
    val vertragsId: Long? = null,
    val vertragsstatus: String,
    val kundennummer: String? = null,
    val vorname: String? = null,
    val nachname: String? = null,
    val email: String? = null,
    val sparteKey: String? = null,
    val sparteName: String? = null,
    val tarifId: Long? = null,
    val tarifName: String? = null,
    val tarifvariante: String? = null,
    val grundpraemieMonatlich: BigDecimal? = null,
    val basisJahrespraemie: BigDecimal? = null,
    val dmnZuschlagJahrEuro: BigDecimal? = null,
    val berechneteJahrespraemie: BigDecimal? = null,
    val monatsbeitrag: BigDecimal? = null,
    val treuerabattAngewendet: Boolean = false,
    val deckungssumme: BigDecimal? = null,
    val zahlungsweise: String? = null,
    val widerrufAktiv: Boolean = false,
    val remainingWiderrufSeconds: Long = 0L,
    val schufaBonitaetsScore: Int? = null,
    val schufaDokumentName: String? = null,
    val schufaAusstellungsdatum: String? = null,
    val schufaNegativmerkmale: String? = null,
    val schufaKorrekturHinweis: String? = null,
    val bonitaetAbweichungHinweis: String? = null,
    val ablehnungsgrund: String? = null,
    val pruefnotiz: String? = null
)

data class VertragUebersichtItem(
    val vertragsId: Long,
    val processInstanceKey: Long? = null,
    val vertragsstatus: String,
    val kundennummer: String? = null,
    val vorname: String? = null,
    val nachname: String? = null,
    val email: String? = null,
    val sparteKey: String? = null,
    val sparteName: String? = null,
    val tarifName: String? = null,
    val tarifvariante: String? = null,
    val grundpraemieMonatlich: BigDecimal? = null,
    val basisJahrespraemie: BigDecimal? = null,
    val dmnZuschlagJahrEuro: BigDecimal? = null,
    val berechneteJahrespraemie: BigDecimal? = null,
    val monatsbeitrag: BigDecimal? = null,
    val treuerabattAngewendet: Boolean = false,
    val deckungssumme: BigDecimal? = null,
    val zahlungsweise: String? = null,
    val schufaBonitaetsScore: Int? = null,
    val schufaDokumentName: String? = null,
    val schufaAusstellungsdatum: String? = null,
    val schufaNegativmerkmale: String? = null,
    val schufaKorrekturHinweis: String? = null,
    val bonitaetAbweichungHinweis: String? = null,
    val ablehnungsgrund: String? = null,
    val pruefnotiz: String? = null
)

data class DeleteVertraegeResponse(
    val deletedCount: Long,
    val status: String = "DELETED"
)

class KuendigungRequest {
    var kuendigungsgrund: String? = null
    var aktion: String? = null
}

data class KuendigungResponse(
    val processInstanceKey: Long,
    val processId: String,
    val vertragId: Long,
    val aktion: String,
    val kuendigungsgrund: String,
    val vertragsstatus: String,
    val erwarteterStatus: String,
    val treuerabattAngewendet: Boolean = false,
    val berechneteJahrespraemie: BigDecimal? = null,
    val monatsbeitrag: BigDecimal? = null
)

data class PublicSparteItem(
    val id: Long?,
    val name: String?,
    val genehmigungspflichtig: Boolean?,
    val gesundheitspruefungErforderlich: Boolean?
)

data class PublicTarifItem(
    val id: Long?,
    val sparteName: String?,
    val sparteKey: String?,
    val tarifName: String?,
    val tarifvariante: String?,
    val grundpraemieMonatlich: BigDecimal?,
    val basisJahrespraemie: BigDecimal?,
    val deckungssumme: BigDecimal?,
    val beschreibung: String?
)

data class PublicFahrzeugItem(
    val fin: String,
    val hsn: String?,
    val tsn: String?,
    val marke: String?,
    val modell: String?,
    val antriebsart: String?,
    val leistungKw: Int?,
    val fahrzeugwert: BigDecimal?,
    val erstzulassung: String?,
    val basisJahrespreis: BigDecimal?
)

data class PublicStammdatenResponse(
    val camundaConnected: Boolean,
    val processId: String,
    val sparten: List<PublicSparteItem>,
    val tarife: List<PublicTarifItem>,
    val fahrzeuge: List<PublicFahrzeugItem>
)

private data class PendingAntragSnapshot(
    val vorname: String,
    val nachname: String,
    val email: String?,
    val sparteKey: String?,
    val sparteName: String?,
    val tarifId: Long?,
    val tarifName: String?,
    val tarifvariante: String?,
    val grundpraemieMonatlich: BigDecimal?,
    val basisJahrespraemie: BigDecimal?,
    val deckungssumme: BigDecimal?,
    val zahlungsweise: String,
    val startedAt: String
)

private data class CachedNachweis(
    val result: SchufaExtraktionResult,
    val createdAt: Instant
)

data class IdentityCheckOutcome(
    val manuellePruefungErforderlich: Boolean,
    val bonitaetAbweichungHinweis: String?
)

private data class CamundaInstanceInfo(
    val state: String,
    val hasIncident: Boolean,
    val startDate: String?,
    val endDate: String?
)

@RestController
@RequestMapping("/api/antrag")
@CrossOrigin(origins = ["http://localhost:3000", "http://localhost:5173"])
class AntragRestController(
    private val camundaClient: CamundaClient,
    private val versicherungssparteRepository: VersicherungssparteRepository,
    private val tarifRepository: TarifRepository,
    private val vertragRepository: VertragRepository,
    private val vertragService: VertragService,
    private val schufaPdfParserService: SchufaPdfParserService,
    private val gesundheitsdatenService: GesundheitsdatenService,
    private val mailNotificationService: MailNotificationService,
    @Value("\${camunda.process.onboarding-id:BPMS_3_final_prototyp_edit}")
    private val onboardingProcessId: String,
    @Value("\${camunda.process.rueckgewinnung-id:BPA-C-Rueckgewinnung}")
    private val rueckgewinnungProcessId: String,
    @Value("\${camunda.client.rest-address:http://localhost:8080}")
    private val camundaRestAddress: String,
    private val fahrzeugRepository: FahrzeugRepository? = null,
    private val camundaAutoDeployService: CamundaAutoDeployService? = null,
    private val zahnzusatzDetailsService: ZahnzusatzDetailsService? = null,
    private val pflegezusatzDetailsService: PflegezusatzDetailsService? = null,
    private val kfzVersicherungDetailsService: KfzVersicherungDetailsService? = null,
    private val hausratDetailsService: HausratDetailsService? = null,
    private val privathaftpflichtDetailsService: PrivathaftpflichtDetailsService? = null
) {
    private val logger = LoggerFactory.getLogger(AntragRestController::class.java)
    private val jsonParser = JsonParserFactory.getJsonParser()
    private val jsonMapper = JsonMapper.builder().build()
    private val httpClient: HttpClient = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(2))
        .build()
    private val pendingSnapshots = ConcurrentHashMap<Long, PendingAntragSnapshot>()
    private val nachweisCache = ConcurrentHashMap<String, CachedNachweis>()

    @GetMapping("/stammdaten")
    @Transactional(readOnly = true)
    fun getPublicStammdaten(): ResponseEntity<PublicStammdatenResponse> {
        val camundaUp = runCatching {
            camundaClient.newTopologyRequest().send().join()
            true
        }.getOrDefault(false)

        val sparten = versicherungssparteRepository.findAll(Sort.by("id")).map { s ->
            PublicSparteItem(
                id = s.id,
                name = s.name,
                genehmigungspflichtig = s.genehmigungspflichtig,
                gesundheitspruefungErforderlich = s.gesundheitspruefungErforderlich
            )
        }

        val tarife = tarifRepository.findAll(Sort.by("id")).map { t ->
            PublicTarifItem(
                id = t.id,
                sparteName = t.versicherungssparte?.name,
                sparteKey = deriveSparteKeyFromTarif(t),
                tarifName = t.tarifName,
                tarifvariante = t.tarifvariante,
                grundpraemieMonatlich = t.grundpraemieMonatlich,
                basisJahrespraemie = t.basisJahrespraemie
                    ?: t.grundpraemieMonatlich?.multiply(BigDecimal("12"))?.setScale(2, RoundingMode.HALF_UP),
                deckungssumme = t.deckungssumme,
                beschreibung = t.beschreibung
            )
        }

        val fahrzeuge = fahrzeugRepository?.findAll(Sort.by("fin"))?.mapNotNull { f ->
            val finVal = f.fin ?: return@mapNotNull null
            PublicFahrzeugItem(
                fin = finVal,
                hsn = f.hsn,
                tsn = f.tsn,
                marke = f.marke,
                modell = f.modell,
                antriebsart = f.antriebsart?.name,
                leistungKw = f.leistungKw,
                fahrzeugwert = f.fahrzeugwert,
                erstzulassung = f.erstzulassung?.toString(),
                basisJahrespreis = f.basisJahrespreis
            )
        } ?: emptyList()

        // Datenschutz: bewusst KEINE Kundendaten, KEINE IBANs, KEINE Geburtsdaten/Scores/Diagnosen!
        return ResponseEntity.ok(
            PublicStammdatenResponse(
                camundaConnected = camundaUp,
                processId = onboardingProcessId,
                sparten = sparten,
                tarife = tarife,
                fahrzeuge = fahrzeuge
            )
        )
    }

    @PostMapping("/camunda/deploy")
    fun triggerCamundaDeploy(): ResponseEntity<Any> {
        val service = camundaAutoDeployService
            ?: return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(
                AntragErrorResponse("Camunda Auto-Deploy-Service ist nicht verfügbar.")
            )
        val summary = service.deployAll(force = true)
        return if (summary.camundaConnected) {
            ResponseEntity.ok(summary)
        } else {
            ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(summary)
        }
    }

    @PostMapping("/start")
    fun starteAntrag(@RequestBody request: AntragRequest): ResponseEntity<Any> {
        val vorname = request.vorname?.trim().orEmpty()
        val nachname = request.nachname?.trim().orEmpty()
        val geburtsdatumRaw = request.geburtsdatum.orEmpty()
        val geburtsdatum = request.geburtsdatum?.trim().orEmpty()
        val normalizedGeburtsdatum = SchufaPdfParserService.normalizeIsoDate(geburtsdatum)
        val sparteEingabe = request.sparte?.trim()?.ifBlank { null }
            ?: inferSparteFromTarif(request.tarifName)
            ?: "zahnzusatz"
        val mitarbeiter = request.mitarbeiter?.trim()?.ifBlank { null } ?: "SELF_SERVICE"
        val bestandskunde = request.bestandskunde ?: false

        if (vorname.isBlank() || nachname.isBlank()) {
            return ResponseEntity.badRequest().body(
                AntragErrorResponse("Vorname und Nachname müssen ausgefüllt sein.")
            )
        }

        val alter = normalizedGeburtsdatum?.let(::calculateAge)
        val geburtsdatumNeedsReview = normalizedGeburtsdatum == null
        val requestedDriverDate = request.juengsterFahrerGeburtsdatum?.trim()?.ifBlank { null }
        val normalizedDriverDate = requestedDriverDate?.let { SchufaPdfParserService.normalizeIsoDate(it) }
        val driverBirthdateNeedsReview = requestedDriverDate != null && normalizedDriverDate == null

        val isMultiSparteProcess = onboardingProcessId != "BPA-C-Online-Gesundheit"
        val normalizedSparteKey = normalizeSparteKey(sparteEingabe, request.tarifName)
        if (normalizedSparteKey == "zahnzusatz" && (request.fehlendeZaehneAnzahl ?: 0) > 32) {
            return ResponseEntity.badRequest().body(
                AntragErrorResponse("Die Anzahl fehlender Zähne darf höchstens 32 betragen.")
            )
        }
        val sparteLookupName = when (normalizedSparteKey) {
            "KFZ" -> "KFZ"
            "HAUSRAT", "PRIVATHAFTPFLICHT" -> "Sach"
            "zahnzusatz", "pflegezusatz" -> "Gesundheit"
            else -> sparteEingabe
        }

        val sparteEntity = resolveSparte(sparteEingabe) ?: resolveSparte(sparteLookupName)
        val sparteId = sparteEntity?.id
        if (sparteEntity == null || sparteId == null) {
            val verfuegbare = versicherungssparteRepository
                .findAll()
                .mapNotNull { it.name?.trim() }
                .filter { it.isNotBlank() }
                .joinToString(", ")
                .ifBlank { "keine Sparten vorhanden" }
            return ResponseEntity.badRequest().body(
                AntragErrorResponse("Unbekannte Versicherungssparte '$sparteEingabe'. Verfügbar: $verfuegbare")
            )
        }

        val tarifEntity = resolveTarif(sparteId, normalizedSparteKey, request.tarifID, request.tarifName, request.tarifvariante)
        if (tarifEntity == null && (request.tarifID != null || !request.tarifName.isNullOrBlank())) {
            return ResponseEntity.badRequest().body(
                AntragErrorResponse("Kein passender Tarif gefunden (tarifID=${request.tarifID}, tarifName='${request.tarifName}').")
            )
        }

        val effectiveTarifName = tarifEntity?.tarifName ?: request.tarifName?.trim().orEmpty()
        val effectiveTarifVariante = tarifEntity?.tarifvariante ?: request.tarifvariante?.trim().orEmpty()
        val effectiveZahlungsweise = request.zahlungsweise?.trim()?.uppercase()?.ifBlank { null } ?: "MONATLICH"
        val effectiveGewicht = request.gewichtKg ?: request.koerpergewichtKg

        val token = request.bonitaetNachweisToken
            ?.trim()
            ?.ifBlank { null }
            ?: return ResponseEntity.badRequest().body(
                AntragErrorResponse("Bitte laden Sie zuerst den Bonitätsnachweis hoch.")
            )
        val cachedNachweis = lookupCachedNachweis(token)
            ?: return ResponseEntity.badRequest().body(
                AntragErrorResponse("Der Bonitätsnachweis ist abgelaufen oder ungültig. Bitte laden Sie die PDF erneut hoch.")
            )

        val effectiveDokumentName = cachedNachweis?.dokumentName
            ?: request.bonitaetDokumentName?.trim()?.ifBlank { null }
            ?: request.schufaDokumentName?.trim()?.ifBlank { null }
        val effectivePdfVorname = cachedNachweis?.vorname
            ?: request.bonitaetPdfVorname?.trim()?.ifBlank { null }
        val effectivePdfNachname = cachedNachweis?.nachname
            ?: request.bonitaetPdfNachname?.trim()?.ifBlank { null }
        val effectivePdfGeburtsdatum = cachedNachweis?.geburtsdatum
            ?: request.bonitaetPdfGeburtsdatum?.trim()?.ifBlank { null }
        val effectiveAusstellungsdatum = cachedNachweis?.ausstellungsdatum
            ?: request.schufaAusstellungsdatum?.trim()?.ifBlank { null }
        val effectiveNegativmerkmale = cachedNachweis?.negativmerkmale
            ?: request.schufaNegativmerkmale?.trim()?.ifBlank { null }
        val effectiveBonitaet = cachedNachweis.bonitaetsScore

        val identityCheck = evaluateIdentityCheck(
            antragVorname = vorname,
            antragNachname = nachname,
            antragGeburtsdatum = geburtsdatum,
            dokumentName = effectiveDokumentName,
            pdfVorname = effectivePdfVorname,
            pdfNachname = effectivePdfNachname,
            pdfGeburtsdatum = effectivePdfGeburtsdatum,
            korrekturHinweis = request.schufaKorrekturHinweis
        )
        val manuellePruefungErforderlich = identityCheck.manuellePruefungErforderlich ||
            effectiveBonitaet == null ||
            geburtsdatumNeedsReview ||
            driverBirthdateNeedsReview

        val strasse = request.strasse?.trim().orEmpty()
        val hausnummer = request.hausnummer?.trim().orEmpty()
        val plz = request.plz?.trim().orEmpty()
        val ort = request.ort?.trim().orEmpty()
        val anschriftComposed = listOf(
            listOf(strasse, hausnummer).filter { it.isNotBlank() }.joinToString(" "),
            listOf(plz, ort).filter { it.isNotBlank() }.joinToString(" ")
        ).filter { it.isNotBlank() }.joinToString(", ")
        val effectiveAnschrift = request.anschrift?.trim()?.ifBlank { null } ?: anschriftComposed

        val vorerkrankungenList: List<String> = extractVorerkrankungenList(request)
        val hasVorerkrankungenBool: Boolean = when (val raw = request.vorerkrankungen) {
            is Boolean -> raw
            is Collection<*> -> raw.any { it != null && it.toString().isNotBlank() }
            is String -> raw.equals("true", ignoreCase = true)
            else -> vorerkrankungenList.isNotEmpty()
        }

        val effectiveVorschaedenAnzahl = request.vorschaedenAnzahl ?: request.vorschadenAnzahl ?: 0
        val effectiveVorschaedenHoehe = request.vorschaedenHoehe ?: 0.0
        val effectiveFahrerDate = normalizedDriverDate ?: normalizedGeburtsdatum

        // Basis-Jahresprämie bestimmen (ohne Schatten-Tabellen!)
        val requestedFin = request.fin?.trim()?.ifBlank { null }
        val existingFahrzeug = requestedFin?.let { fin -> fahrzeugRepository?.findById(fin)?.orElse(null) }
        val selectedFahrzeug = if (
            normalizedSparteKey == "KFZ" &&
            requestedFin != null &&
            existingFahrzeug == null
        ) {
            val repository = fahrzeugRepository
                ?: throw IllegalStateException("Fahrzeug-Repository ist für eine freie FIN-Eingabe nicht verfügbar.")
            repository.save(
                Fahrzeug().apply {
                    fin = requestedFin
                    basisJahrespreis = BigDecimal("420.00")
                    marke = request.marke?.trim()?.ifBlank { null }
                    modell = request.modell?.trim()?.ifBlank { null }
                    antriebsart = request.antriebsart?.trim()?.uppercase()?.ifBlank { null }
                        ?.let { runCatching { KfzAntriebsart.valueOf(it) }.getOrNull() }
                    leistungKw = request.leistungKw
                    fahrzeugwert = request.fahrzeugwert?.let(BigDecimal::valueOf)
                    erstzulassung = request.erstzulassung?.trim()?.ifBlank { null }
                        ?.let(SchufaPdfParserService::normalizeIsoDate)
                        ?.let(LocalDate::parse)
                    hsn = request.hsn?.trim()?.ifBlank { null }
                    tsn = request.tsn?.trim()?.ifBlank { null }
                }
            )
        } else {
            existingFahrzeug
        }
        val basisJahrespraemie: BigDecimal = when (normalizedSparteKey) {
            "KFZ" -> selectedFahrzeug?.basisJahrespreis ?: BigDecimal("420.00")
            "HAUSRAT", "PRIVATHAFTPFLICHT" -> BigDecimal.ZERO
            "zahnzusatz" -> tarifEntity?.basisJahrespraemie?.takeIf { it.signum() > 0 } ?: BigDecimal("180.00")
            "pflegezusatz" -> tarifEntity?.basisJahrespraemie?.takeIf { it.signum() > 0 } ?: BigDecimal("320.00")
            else -> tarifEntity?.basisJahrespraemie
                ?: tarifEntity?.grundpraemieMonatlich?.multiply(BigDecimal("12"))
                ?: BigDecimal.ZERO
        }.setScale(2, RoundingMode.HALF_UP)

        val variablen = mutableMapOf<String, Any>(
            "vorname" to vorname,
            "nachname" to nachname,
            "sparte" to if (isMultiSparteProcess) normalizedSparteKey else sparteId.toString(),
            "sparteKey" to normalizedSparteKey,
            "sparteName" to (sparteEntity.name ?: sparteEingabe),
            "mitarbeiter" to mitarbeiter,
            "bestandskunde" to bestandskunde,
            "manuellePruefungErforderlich" to manuellePruefungErforderlich,
            "raucher" to (request.raucher ?: false),
            "vorerkrankungen" to if (isMultiSparteProcess) vorerkrankungenList else hasVorerkrankungenBool,
            "zahlungsweise" to effectiveZahlungsweise,
            "basisJahrespraemie" to basisJahrespraemie.toDouble()
        )

        normalizedGeburtsdatum?.let { variablen["geburtsdatum"] = it }
            ?: geburtsdatumRaw.takeIf { it.isNotBlank() }?.let { variablen["geburtsdatum"] = it }
        alter?.let { variablen["alter"] = it }
        effectiveBonitaet?.let { variablen["bonitaetsScore"] = it }
        if (manuellePruefungErforderlich) {
            variablen["vertragsstatus"] = VertragsStatus.IN_PRUEFUNG.name
        }

        tarifEntity?.id?.let { variablen["tarifID"] = it }
        if (effectiveTarifName.isNotBlank()) variablen["tarifName"] = effectiveTarifName
        if (effectiveTarifVariante.isNotBlank()) variablen["tarifvariante"] = effectiveTarifVariante

        putIfNotBlank(variablen, "kundennummer", request.kundennummer)
        putIfNotBlank(variablen, "email", request.email)
        putIfNotBlank(variablen, "telefonnummer", request.telefonnummer)
        putIfNotBlank(variablen, "strasse", strasse)
        putIfNotBlank(variablen, "hausnummer", hausnummer)
        putIfNotBlank(variablen, "plz", plz)
        putIfNotBlank(variablen, "ort", ort)
        putIfNotBlank(variablen, "anschrift", effectiveAnschrift)
        putIfNotBlank(variablen, "berufsgruppe", request.berufsgruppe)
        putIfNotBlank(variablen, "iban", request.iban)
        putIfNotBlank(variablen, "versicherungsbeginn", request.versicherungsbeginn)
        putIfNotBlank(variablen, "vorerkrankungenDetails", request.vorerkrankungenDetails)
        putIfNotBlank(variablen, "ambulanteStationaereBehandlungen", request.ambulanteStationaereBehandlungen)
        putIfNotBlank(variablen, "behandlungenDetails", request.behandlungenDetails)
        putIfNotBlank(variablen, "medikamenteHilfsmittelDetails", request.medikamenteHilfsmittelDetails)
        putIfNotBlank(variablen, "geplanteEingriffeDetails", request.geplanteEingriffeDetails)
        putIfNotBlank(variablen, "bonitaetDokumentName", effectiveDokumentName)
        putIfNotBlank(variablen, "schufaDokumentName", effectiveDokumentName)
        putIfNotBlank(variablen, "bonitaetPdfVorname", effectivePdfVorname)
        putIfNotBlank(variablen, "bonitaetPdfNachname", effectivePdfNachname)
        putIfNotBlank(variablen, "bonitaetPdfGeburtsdatum", effectivePdfGeburtsdatum)
        putIfNotBlank(variablen, "schufaAusstellungsdatum", effectiveAusstellungsdatum)
        putIfNotBlank(variablen, "schufaNegativmerkmale", effectiveNegativmerkmale)
        putIfNotBlank(variablen, "schufaKorrekturHinweis", request.schufaKorrekturHinweis)
        putIfNotBlank(variablen, "bonitaetAbweichungHinweis", identityCheck.bonitaetAbweichungHinweis)

        request.selbstbeteiligung?.let { variablen["selbstbeteiligung"] = it }
        request.koerpergroesseCm?.let { variablen["koerpergroesseCm"] = it }
        effectiveGewicht?.let {
            variablen["gewichtKg"] = it
            variablen["koerpergewichtKg"] = it
        }
        variablen["medikamenteUndHilfsmittel"] = request.medikamenteUndHilfsmittel ?: false
        variablen["geplanteEingriffe"] = request.geplanteEingriffe ?: false

        if (normalizedSparteKey == "zahnzusatz" || normalizedSparteKey == "pflegezusatz") {
            val gesundheitsdatenId = gesundheitsdatenService.create(
                GesundheitsdatenDTO().apply {
                    koerpergroesseCm = request.koerpergroesseCm
                    gewichtKg = effectiveGewicht
                    raucher = request.raucher
                    vorerkrankungen = hasVorerkrankungenBool
                    vorerkrankungenDetails = request.vorerkrankungenDetails?.trim()?.ifBlank { null }
                    vorerkrankungenListe = vorerkrankungenList
                    geplanteEingriffe = request.geplanteEingriffe
                }
            )
            variablen["gesundheitsdatenId"] = gesundheitsdatenId
        }

        // Sparten-DMN-Variablen setzen & typisierte Details SYNCHRON VOR Zeebe-Start persistieren!
        when (normalizedSparteKey) {
            "zahnzusatz" -> {
                val fehlende = request.fehlendeZaehneAnzahl ?: 0
                val zahnersatz = request.vorhandenerZahnersatzAnzahl ?: 0
                val erneuerung = request.zahnersatzErneuerungsbeduerftig ?: false
                val angeraten = request.angerateneBehandlungen ?: false
                val fehlstellung = request.zahnfehlstellungenVorhanden ?: false
                val kfo = request.kieferorthopaedieGeplant ?: false
                val laufend = request.laufendeBehandlung ?: false
                val erstattung = request.gewuenschterErstattungssatzProzent?.trim()?.ifBlank { null } ?: "80"
                val knirsch = request.knirscherschieneVerordnet ?: false
                val paro = request.parodontoseBehandlung ?: false

                variablen["fehlendeZaehneAnzahl"] = fehlende
                variablen["vorhandenerZahnersatzAnzahl"] = zahnersatz
                variablen["zahnersatzErneuerungsbeduerftig"] = erneuerung
                variablen["angerateneBehandlungen"] = angeraten
                putIfNotBlank(variablen, "angerateneBehandlungenDetails", request.angerateneBehandlungenDetails)
                variablen["zahnfehlstellungenVorhanden"] = fehlstellung
                variablen["kieferorthopaedieGeplant"] = kfo
                variablen["laufendeBehandlung"] = laufend
                variablen["gewuenschterErstattungssatzProzent"] = erstattung
                variablen["knirscherschieneVerordnet"] = knirsch
                variablen["parodontoseBehandlung"] = paro

                zahnzusatzDetailsService?.let { svc ->
                    val dto = ZahnzusatzDetailsDTO().apply {
                        fehlendeZaehneAnzahl = fehlende
                        vorhandenerZahnersatzAnzahl = zahnersatz
                        zahnersatzErneuerungsbeduerftig = erneuerung
                        angerateneBehandlungen = angeraten
                        angerateneBehandlungenDetails = request.angerateneBehandlungenDetails?.trim()?.ifBlank { null }
                        zahnfehlstellungenVorhanden = fehlstellung
                        kieferorthopaedieGeplant = kfo
                        laufendeBehandlung = laufend
                        gewuenschterErstattungssatzProzent = erstattung
                        knirscherschieneVerordnet = knirsch
                        parodontoseBehandlung = paro
                    }
                    variablen["zahnzusatzDetailsId"] = svc.create(dto)
                }
            }

            "pflegezusatz" -> {
                val pgRaw = request.pflegegradStatus?.trim()?.uppercase()?.ifBlank { null } ?: "KEINER"
                val vaRaw = request.versorgungsart?.trim()?.uppercase()?.ifBlank { null } ?: "AMBULANT_UND_STATIONAER"
                val einschraenkungen = request.einschraenkungenAlltag ?: false
                val schwerbeh = request.schwerbehindertenausweis ?: false
                val frueherAbg = request.fruehererAntragAbgelehnt ?: false
                val vorvers = request.vorversicherungPflegeVorhanden ?: false
                val monatsrente = request.gewuenschteMonatsrente ?: 1000.0
                val tagessatz = request.gewuenschterTagessatz ?: 40.0
                val dynamik = request.dynamikAktiv ?: false

                variablen["pflegegradStatus"] = pgRaw
                variablen["einschraenkungenAlltag"] = einschraenkungen
                putIfNotBlank(variablen, "einschraenkungenDetails", request.einschraenkungenDetails)
                variablen["schwerbehindertenausweis"] = schwerbeh
                variablen["fruehererAntragAbgelehnt"] = frueherAbg
                variablen["vorversicherungPflegeVorhanden"] = vorvers
                variablen["versorgungsart"] = vaRaw
                variablen["gewuenschteMonatsrente"] = monatsrente
                variablen["gewuenschterTagessatz"] = tagessatz
                variablen["dynamikAktiv"] = dynamik

                pflegezusatzDetailsService?.let { svc ->
                    val dto = PflegezusatzDetailsDTO().apply {
                        pflegegradStatus = runCatching { PflegegradStatus.valueOf(pgRaw) }.getOrDefault(PflegegradStatus.KEINER)
                        einschraenkungenAlltag = einschraenkungen
                        einschraenkungenDetails = request.einschraenkungenDetails?.trim()?.ifBlank { null }
                        schwerbehindertenausweis = schwerbeh
                        fruehererAntragAbgelehnt = frueherAbg
                        vorversicherungPflegeVorhanden = vorvers
                        versorgungsart = runCatching { PflegeVersorgungsart.valueOf(vaRaw) }.getOrDefault(PflegeVersorgungsart.AMBULANT_UND_STATIONAER)
                        gewuenschteMonatsrente = BigDecimal.valueOf(monatsrente).setScale(2, RoundingMode.HALF_UP)
                        gewuenschterTagessatz = BigDecimal.valueOf(tagessatz).setScale(2, RoundingMode.HALF_UP)
                        dynamikAktiv = dynamik
                    }
                    variablen["pflegezusatzDetailsId"] = svc.create(dto)
                }
            }

            "KFZ" -> {
                val effectiveKfzVariante = request.tarifvariante?.trim()?.uppercase()?.ifBlank { null }
                    ?: effectiveTarifVariante.uppercase().ifBlank { null }
                    ?: "KFZ_HAFTPFLICHT"
                val stellplatzRaw = request.stellplatz?.trim()?.uppercase()?.ifBlank { null } ?: "EINZELGARAGE"
                val km = request.jahreskilometer ?: 12000
                val sfHp = request.sfKlasseHaftpflicht?.trim()?.uppercase()?.ifBlank { null } ?: "SF5"
                val sfVk = request.sfKlasseVollkasko?.trim()?.uppercase()?.ifBlank { null } ?: "SF5"
                val finVal = selectedFahrzeug?.fin ?: request.fin?.trim()?.ifBlank { null }.orEmpty()

                variablen["tarifvariante"] = effectiveKfzVariante
                variablen["select_1uw58l"] = effectiveKfzVariante
                variablen["fin"] = finVal
                variablen["fahrzeugFin"] = finVal
                putIfNotBlank(variablen, "kennzeichen", request.kennzeichen)
                putIfNotBlank(variablen, "hsn", request.hsn ?: selectedFahrzeug?.hsn)
                putIfNotBlank(variablen, "tsn", request.tsn ?: selectedFahrzeug?.tsn)
                putIfNotBlank(variablen, "marke", request.marke ?: selectedFahrzeug?.marke)
                putIfNotBlank(variablen, "modell", request.modell ?: selectedFahrzeug?.modell)
                variablen["jahreskilometer"] = km
                variablen["stellplatz"] = stellplatzRaw
                effectiveFahrerDate?.let {
                    variablen["juengsterFahrerGeburtsdatum"] = it
                    variablen["juengsterFahrer_Date"] = it
                }
                variablen["sfKlasseHaftpflicht"] = sfHp
                variablen["sfKlasseVollkasko"] = sfVk
                variablen["basisJahrespreis"] = basisJahrespraemie.toDouble()

                if (finVal.isNotBlank() && selectedFahrzeug != null && kfzVersicherungDetailsService != null) {
                    val dto = KfzVersicherungDetailsDTO().apply {
                        fahrzeugFin = finVal
                        tarifvariante = runCatching { KfzTarifvariante.valueOf(effectiveKfzVariante) }.getOrNull()
                        stellplatz = runCatching { KfzStellplatz.valueOf(stellplatzRaw) }.getOrNull()
                        jahreskilometer = km
                        juengsterFahrer_Date = effectiveFahrerDate?.let(LocalDate::parse)
                        sfKlasseHaftpflicht = sfHp
                        sfKlasseVollkasko = sfVk
                        kennzeichen = request.kennzeichen?.trim()?.ifBlank { null }
                        hsn = (request.hsn ?: selectedFahrzeug.hsn)?.trim()?.ifBlank { null }
                        tsn = (request.tsn ?: selectedFahrzeug.tsn)?.trim()?.ifBlank { null }
                    }
                    variablen["kfzVersicherungDetailsId"] = kfzVersicherungDetailsService.create(dto)
                }
            }

            "HAUSRAT" -> {
                val wohnflaeche = request.wohnflaecheQm ?: 75
                val gebaeudeRaw = request.gebaeudeart?.trim()?.uppercase()?.ifBlank { null } ?: "MEHRFAMILIENHAUS"
                val bauartRaw = request.bauartklasse?.trim()?.uppercase()?.ifBlank { null } ?: "MASSIVBAUWEISE"
                val lageRaw = request.wohnungslage?.trim()?.uppercase()?.ifBlank { null } ?: "OBERE_ETAGEN"
                val sicherheitRaw = request.sicherheitsstandard?.trim()?.uppercase()?.ifBlank { null } ?: "KEINER"
                val fahrradAktiv = request.fahrraddiebstahlAktiv ?: false
                val fahrradSumme = if (fahrradAktiv) (request.fahrraddiebstahlSumme ?: 0.0) else 0.0
                val elementar = request.elementarschaedenAktiv ?: false
                val glasbruch = request.glasbruchAktiv ?: false

                variablen["wohnflaecheQm"] = wohnflaeche
                variablen["gebaeudeart"] = gebaeudeRaw
                variablen["bauartklasse"] = bauartRaw
                variablen["wohnungslage"] = lageRaw
                variablen["sicherheitsstandard"] = sicherheitRaw
                variablen["vorschaedenAnzahl"] = effectiveVorschaedenAnzahl
                variablen["vorschadenAnzahl"] = effectiveVorschaedenAnzahl
                putIfNotBlank(variablen, "vorschaedenArt", request.vorschaedenArt)
                variablen["fahrraddiebstahlAktiv"] = fahrradAktiv
                variablen["fahrraddiebstahlSumme"] = fahrradSumme
                variablen["elementarschaedenAktiv"] = elementar
                variablen["glasbruchAktiv"] = glasbruch

                hausratDetailsService?.let { svc ->
                    val dto = HausratDetailsDTO().apply {
                        wohnflaecheQm = wohnflaeche
                        gebaeudeart = runCatching { Gebaeudeart.valueOf(gebaeudeRaw) }.getOrDefault(Gebaeudeart.MEHRFAMILIENHAUS)
                        bauartklasse = runCatching { Bauartklasse.valueOf(bauartRaw) }.getOrDefault(Bauartklasse.MASSIVBAUWEISE)
                        wohnungslage = runCatching { Wohnungslage.valueOf(lageRaw) }.getOrDefault(Wohnungslage.OBERE_ETAGEN)
                        sicherheitsstandard = runCatching { Sicherheitsstandard.valueOf(sicherheitRaw) }.getOrDefault(Sicherheitsstandard.KEINER)
                        vorschadenAnzahl = effectiveVorschaedenAnzahl
                        vorschadenArt = request.vorschaedenArt?.trim()?.ifBlank { null }
                        fahrraddiebstahlAktiv = fahrradAktiv
                        fahrraddiebstahlSumme = BigDecimal.valueOf(fahrradSumme).setScale(2, RoundingMode.HALF_UP)
                        elementarschaedenAktiv = elementar
                        glasbruchAktiv = glasbruch
                    }
                    variablen["hausratDetailsId"] = svc.create(dto)
                }
            }

            "PRIVATHAFTPFLICHT" -> {
                val tarifartRaw = request.tarifart?.trim()?.uppercase()?.ifBlank { null } ?: "SINGLE"
                val schadenfrei = request.vorversichererSchadenfrei ?: true
                val gekuendigt = request.vorversicherungGekuendigt ?: false
                val kleintiere = request.kleintiereVorhanden ?: false
                val ehrenamt = request.ehrenamtAktiv ?: false
                val immobilien = request.immobilienbesitz ?: false

                variablen["tarifart"] = tarifartRaw
                variablen["vorversichererSchadenfrei"] = schadenfrei
                variablen["vorversicherungGekuendigt"] = gekuendigt
                variablen["vorschaedenAnzahl"] = effectiveVorschaedenAnzahl
                variablen["vorschadenAnzahl"] = effectiveVorschaedenAnzahl
                variablen["vorschaedenHoehe"] = effectiveVorschaedenHoehe
                variablen["vorschadenHoehe"] = effectiveVorschaedenHoehe
                variablen["kleintiereVorhanden"] = kleintiere
                variablen["ehrenamtAktiv"] = ehrenamt
                variablen["immobilienbesitz"] = immobilien

                privathaftpflichtDetailsService?.let { svc ->
                    val dto = PrivathaftpflichtDetailsDTO().apply {
                        tarifart = runCatching { PhvTarifart.valueOf(tarifartRaw) }.getOrDefault(PhvTarifart.SINGLE)
                        vorversicherungSchadenfrei = schadenfrei
                        vorversicherungGekuendigt = gekuendigt
                        vorschadenAnzahl = effectiveVorschaedenAnzahl
                        vorschadenHoehe = BigDecimal.valueOf(effectiveVorschaedenHoehe).setScale(2, RoundingMode.HALF_UP)
                        kleintiereVorhanden = kleintiere
                        ehrenamtAktiv = ehrenamt
                        immobilienbesitz = immobilien
                    }
                    variablen["privathaftpflichtDetailsId"] = svc.create(dto)
                }
            }
        }

        return try {
            val result = try {
                camundaClient
                    .newCreateInstanceCommand()
                    .bpmnProcessId(onboardingProcessId)
                    .latestVersion()
                    .variables(variablen)
                    .send()
                    .join()
            } catch (firstErr: Exception) {
                if (camundaAutoDeployService == null) throw firstErr
                logger.info("Deploye Camunda-Ressourcen nach und wiederhole Start von {}...", onboardingProcessId)
                camundaAutoDeployService.deployAll(force = false)
                camundaClient
                    .newCreateInstanceCommand()
                    .bpmnProcessId(onboardingProcessId)
                    .latestVersion()
                    .variables(variablen)
                    .send()
                    .join()
            }

            pendingSnapshots[result.processInstanceKey] = PendingAntragSnapshot(
                vorname = vorname,
                nachname = nachname,
                email = request.email?.trim()?.ifBlank { null },
                sparteKey = normalizedSparteKey,
                sparteName = sparteEntity.name,
                tarifId = tarifEntity?.id,
                tarifName = effectiveTarifName.ifBlank { null },
                tarifvariante = effectiveTarifVariante.ifBlank { null },
                grundpraemieMonatlich = tarifEntity?.grundpraemieMonatlich,
                basisJahrespraemie = basisJahrespraemie,
                deckungssumme = tarifEntity?.deckungssumme,
                zahlungsweise = effectiveZahlungsweise,
                startedAt = Instant.now().toString()
            )

            ResponseEntity.ok(
                AntragResponse(
                    processInstanceKey = result.processInstanceKey,
                    status = "EINGEGANGEN",
                    processId = onboardingProcessId,
                    sparteId = sparteId,
                    sparteKey = normalizedSparteKey,
                    sparteName = sparteEntity.name,
                    tarifId = tarifEntity?.id,
                    tarifName = effectiveTarifName.ifBlank { null },
                    tarifvariante = effectiveTarifVariante.ifBlank { null },
                    alter = alter
                )
            )
        } catch (ex: Exception) {
            logger.error("Fehler beim Starten von {}", onboardingProcessId, ex)
            ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(
                AntragErrorResponse(
                    "Camunda 8 konnte den Prozess $onboardingProcessId nicht starten: ${ex.message ?: "Verbindungsfehler"}"
                )
            )
        }
    }

    @PostMapping("/dokument/schufa", consumes = [MediaType.MULTIPART_FORM_DATA_VALUE])
    fun parseSchufaDokument(
        @RequestParam("file") file: MultipartFile,
        @RequestParam(required = false) vorname: String?,
        @RequestParam(required = false) nachname: String?,
        @RequestParam(required = false) geburtsdatum: String?
    ): ResponseEntity<Any> {
        if (file.isEmpty) {
            return ResponseEntity.badRequest().body(
                AntragErrorResponse("Die hochgeladene Datei ist leer.")
            )
        }
        if (file.size > MAX_SCHUFA_PDF_BYTES) {
            return ResponseEntity.badRequest().body(
                AntragErrorResponse("Die PDF-Datei darf maximal 5 MB groß sein.")
            )
        }

        val mimeType = file.contentType?.substringBefore(';')?.trim()?.lowercase()
        if (mimeType != "application/pdf") {
            return ResponseEntity.badRequest().body(
                AntragErrorResponse("Ungültiges Dateiformat. Es werden nur PDF-Dateien (application/pdf) akzeptiert.")
            )
        }

        val bytes = try {
            file.bytes
        } catch (ex: Exception) {
            logger.warn("Fehler beim Lesen des Bonitäts-Uploads: {}", ex.message)
            return ResponseEntity.badRequest().body(
                AntragErrorResponse("Die hochgeladene Datei konnte nicht gelesen werden.")
            )
        }

        val hasPdfHeader = bytes.size >= 4 &&
            bytes[0] == '%'.code.toByte() &&
            bytes[1] == 'P'.code.toByte() &&
            bytes[2] == 'D'.code.toByte() &&
            bytes[3] == 'F'.code.toByte()
        if (!hasPdfHeader) {
            return ResponseEntity.badRequest().body(
                AntragErrorResponse("Ungültiges Dateiformat. Die Datei enthält keinen gültigen PDF-Header.")
            )
        }

        return try {
            val dokumentName = file.originalFilename?.trim()?.ifBlank { null } ?: "bonitaetsnachweis.pdf"
            val parsed = schufaPdfParserService.parse(bytes, dokumentName, vorname, nachname, geburtsdatum)
            val token = storeCachedNachweis(parsed)
            ResponseEntity.ok(parsed.copy(nachweisToken = token))
        } catch (ex: Exception) {
            logger.warn("Fehler beim Auslesen des Bonitäts-PDFs: {}", ex.message)
            ResponseEntity.badRequest().body(
                AntragErrorResponse("Das PDF-Dokument konnte nicht ausgelesen werden. Bitte prüfen Sie die Datei.")
            )
        }
    }

    @ExceptionHandler(MaxUploadSizeExceededException::class)
    fun handleMaxUploadSize(): ResponseEntity<AntragErrorResponse> =
        ResponseEntity.badRequest().body(
            AntragErrorResponse("Die PDF-Datei darf maximal 5 MB groß sein.")
        )

    @GetMapping("/status/{processInstanceKey}")
    @Transactional(readOnly = true)
    fun getLiveStatus(@PathVariable processInstanceKey: Long): ResponseEntity<Any> {
        val camundaInfo = fetchCamundaInstance(processInstanceKey)
        var vertrag = vertragRepository.findFirstByProcessInstanceKey(processInstanceKey)

        if (vertrag == null) {
            val fallbackVertragId = fetchVertragIdFromCamundaVariables(processInstanceKey)
            if (fallbackVertragId != null) {
                vertrag = vertragRepository.findById(fallbackVertragId).orElse(null)
            }
        }

        if (vertrag != null) {
            val statusName = vertrag.status?.name ?: "EINGEGANGEN"
            val widerrufTaskKey = if (statusName == "AKTIVIERT") {
                findOpenWiderrufUserTaskKey(processInstanceKey)
            } else null
            val remainingSec = if (widerrufTaskKey != null && vertrag.aktiviertAmEpochMs != null) {
                val elapsed = (System.currentTimeMillis() - vertrag.aktiviertAmEpochMs!!) / 1000L
                (WIDERRUF_WINDOW_SECONDS - elapsed).coerceAtLeast(0L)
            } else if (widerrufTaskKey != null) {
                WIDERRUF_WINDOW_SECONDS
            } else 0L

            val derivedProcessState = camundaInfo?.state ?: if (statusName == "IN_PRUEFUNG" || widerrufTaskKey != null) "ACTIVE" else "COMPLETED"
            val monatsbeitrag = vertrag.berechneteJahrespraemie
                ?.divide(BigDecimal("12"), 2, RoundingMode.HALF_UP)
                ?: vertrag.tarif?.grundpraemieMonatlich

            // Sicherheit: Niemals genehmigungUserTaskKey an das Kundenportal liefern!
            return ResponseEntity.ok(
                AntragLiveStatusResponse(
                    processInstanceKey = processInstanceKey,
                    processState = derivedProcessState,
                    hasIncident = camundaInfo?.hasIncident ?: false,
                    startDate = camundaInfo?.startDate,
                    endDate = camundaInfo?.endDate,
                    vertragsId = vertrag.id,
                    vertragsstatus = statusName,
                    kundennummer = vertrag.kundennummer?.kundennummer,
                    vorname = vertrag.kundennummer?.vorname,
                    nachname = vertrag.kundennummer?.nachname,
                    email = vertrag.kundennummer?.email,
                    sparteKey = vertrag.sparteKey,
                    sparteName = vertrag.tarif?.versicherungssparte?.name,
                    tarifId = vertrag.tarif?.id,
                    tarifName = vertrag.tarif?.tarifName,
                    tarifvariante = vertrag.tarif?.tarifvariante,
                    grundpraemieMonatlich = vertrag.tarif?.grundpraemieMonatlich,
                    basisJahrespraemie = vertrag.basisJahrespraemie,
                    dmnZuschlagJahrEuro = vertrag.dmnZuschlagJahrEuro,
                    berechneteJahrespraemie = vertrag.berechneteJahrespraemie,
                    monatsbeitrag = monatsbeitrag,
                    treuerabattAngewendet = vertrag.treuerabattAngewendet,
                    deckungssumme = vertrag.tarif?.deckungssumme,
                    zahlungsweise = vertrag.zahlungsweise?.name,
                    widerrufAktiv = widerrufTaskKey != null,
                    remainingWiderrufSeconds = remainingSec,
                    schufaBonitaetsScore = vertrag.schufaBonitaetsScore,
                    schufaDokumentName = vertrag.schufaDokumentName,
                    schufaAusstellungsdatum = vertrag.schufaAusstellungsdatum,
                    schufaNegativmerkmale = vertrag.schufaNegativmerkmale,
                    schufaKorrekturHinweis = vertrag.schufaKorrekturHinweis,
                    bonitaetAbweichungHinweis = vertrag.bonitaetAbweichungHinweis,
                    ablehnungsgrund = vertrag.effectiveAblehnungsgrund(),
                    pruefnotiz = vertrag.pruefnotiz
                )
            )
        }

        val snapshot = pendingSnapshots[processInstanceKey]
        if (snapshot != null || camundaInfo != null) {
            return ResponseEntity.ok(
                AntragLiveStatusResponse(
                    processInstanceKey = processInstanceKey,
                    processState = camundaInfo?.state ?: "ACTIVE",
                    hasIncident = camundaInfo?.hasIncident ?: false,
                    startDate = camundaInfo?.startDate ?: snapshot?.startedAt,
                    endDate = camundaInfo?.endDate,
                    vertragsId = null,
                    vertragsstatus = "EINGEGANGEN",
                    kundennummer = null,
                    vorname = snapshot?.vorname,
                    nachname = snapshot?.nachname,
                    email = snapshot?.email,
                    sparteKey = snapshot?.sparteKey,
                    sparteName = snapshot?.sparteName,
                    tarifId = snapshot?.tarifId,
                    tarifName = snapshot?.tarifName,
                    tarifvariante = snapshot?.tarifvariante,
                    grundpraemieMonatlich = snapshot?.grundpraemieMonatlich,
                    basisJahrespraemie = snapshot?.basisJahrespraemie,
                    deckungssumme = snapshot?.deckungssumme,
                    zahlungsweise = snapshot?.zahlungsweise
                )
            )
        }

        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(
            AntragErrorResponse("Kein Vorgang mit der Vorgangs-ID $processInstanceKey gefunden.")
        )
    }

    @PostMapping("/status/{processInstanceKey}/widerrufen")
    fun widerrufeImZeitfenster(
        @PathVariable processInstanceKey: Long,
        @RequestBody(required = false) request: WiderrufRequest?
    ): ResponseEntity<Any> {
        val widerrufTaskKey = findOpenWiderrufUserTaskKey(processInstanceKey)
            ?: return ResponseEntity.status(HttpStatus.CONFLICT).body(
                AntragErrorResponse(
                    "Das 30-Sekunden-Widerrufsfenster ist bereits abgelaufen oder es ist kein offener Widerrufs-Task vorhanden. Sie können den Vertrag jederzeit regulär im Digitalen Postfach kündigen."
                )
            )

        val grund = request?.kuendigungsgrund?.trim()?.ifBlank { null }
            ?: "Sofort-Widerruf innerhalb des 30-Sekunden-Widerrufsfensters"

        vertragRepository.findFirstByProcessInstanceKey(processInstanceKey)?.id?.let { vId ->
            runCatching { vertragService.saveKuendigungsgrund(vId, grund) }
        }

        val completed = completeCamundaUserTask(
            widerrufTaskKey,
            mapOf("kuendigungsgrund" to grund)
        )
        if (!completed) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(
                AntragErrorResponse(
                    "Der Widerruf konnte nicht mehr abgeschlossen werden (die 30-Sekunden-Frist ist vermutlich gerade abgelaufen)."
                )
            )
        }

        return ResponseEntity.ok(
            mapOf(
                "processInstanceKey" to processInstanceKey,
                "widerrufen" to true,
                "kuendigungsgrund" to grund,
                "erwarteterStatus" to "DEAKTIVIERT"
            )
        )
    }

    @GetMapping("/vertraege")
    @Transactional(readOnly = true)
    fun listVertraege(
        @RequestParam(required = false) email: String?,
        @RequestParam(required = false) kundennummer: String?,
        @RequestParam(required = false) keys: String?
    ): List<VertragUebersichtItem> {
        val cleanEmail = email?.trim()?.ifBlank { null }
        val cleanKundennr = kundennummer?.trim()?.ifBlank { null }
        val keySet = keys
            ?.split(",")
            ?.mapNotNull { it.trim().toLongOrNull() }
            ?.toSet()
            ?: emptySet()

        val hasFilter = cleanEmail != null || cleanKundennr != null || keySet.isNotEmpty()
        val alleVertraege = vertragRepository.findAll(Sort.by(Sort.Direction.DESC, "id"))

        val gefiltert = if (!hasFilter) {
            alleVertraege
        } else {
            alleVertraege.filter { vertrag ->
                val kunde = vertrag.kundennummer
                (cleanEmail != null && kunde?.email?.equals(cleanEmail, ignoreCase = true) == true) ||
                    (cleanKundennr != null && kunde?.kundennummer == cleanKundennr) ||
                    (vertrag.processInstanceKey != null && keySet.contains(vertrag.processInstanceKey))
            }
        }

        return gefiltert.map { it.toUebersichtItem() }
    }

    @DeleteMapping("/vertraege")
    fun deleteAlleVertraegeDemo(): ResponseEntity<DeleteVertraegeResponse> {
        val deletedCount = vertragService.deleteAllVertraegeForDemo()
        pendingSnapshots.clear()
        logger.info("Demo-Reset: {} Verträge gelöscht (Stammdaten blieben erhalten).", deletedCount)
        return ResponseEntity.ok(
            DeleteVertraegeResponse(
                deletedCount = deletedCount,
                status = "DELETED"
            )
        )
    }

    @PostMapping("/vertraege/{id}/kuendigen")
    fun kuendigeVertrag(
        @PathVariable id: Long,
        @RequestBody(required = false) request: KuendigungRequest?
    ): ResponseEntity<Any> {
        val vertrag = vertragRepository.findById(id).orElse(null)
            ?: return ResponseEntity.status(HttpStatus.NOT_FOUND).body(
                AntragErrorResponse("Kein Vertrag mit der Vertragsnummer $id gefunden.")
            )

        if (vertrag.status != VertragsStatus.AKTIVIERT) {
            val aktuellerStatus = vertrag.status?.name ?: "UNBEKANNT"
            return ResponseEntity.status(HttpStatus.CONFLICT).body(
                AntragErrorResponse(
                    "Nur aktive Verträge (AKTIVIERT) können gekündigt werden. Aktueller Status: $aktuellerStatus."
                )
            )
        }

        val rawAktion = request?.aktion?.trim()?.uppercase()?.ifBlank { null } ?: "KUENDIGEN"
        val aktion = if (rawAktion == "BEHALTEN") "ANGEBOT_ANGENOMMEN" else rawAktion
        if (aktion != "ANGEBOT_ANGENOMMEN" && aktion != "KUENDIGEN") {
            return ResponseEntity.badRequest().body(
                AntragErrorResponse(
                    "Ungültige Aktion '$rawAktion'. Erwartet wird 'ANGEBOT_ANGENOMMEN' oder 'KUENDIGEN'."
                )
            )
        }

        var updatedDto: VertragDTO? = null
        if (aktion == "ANGEBOT_ANGENOMMEN") {
            updatedDto = try {
                vertragService.applyTreuerabattOnce(id)
            } catch (ex: IllegalStateException) {
                return ResponseEntity.status(HttpStatus.CONFLICT).body(
                    AntragErrorResponse(ex.message ?: "Treuerabatt wurde für Vertrag #$id bereits gewährt.")
                )
            }
        }

        val kuendigungsgrund = request?.kuendigungsgrund?.trim()?.ifBlank { null } ?: "Nicht angegeben"
        val kundennummer = vertrag.kundennummer?.kundennummer.orEmpty()
        val variablen = mapOf<String, Any>(
            "vertragId" to id,
            "vertragIdBackup" to id.toString(),
            "Vertrag" to mapOf("id" to id),
            "kundennummer" to kundennummer,
            "kuendigungsgrund" to kuendigungsgrund,
            "aktion" to aktion
        )

        return try {
            val result = camundaClient
                .newCreateInstanceCommand()
                .bpmnProcessId(rueckgewinnungProcessId)
                .latestVersion()
                .variables(variablen)
                .send()
                .join()

            val erwarteterStatus = if (aktion == "ANGEBOT_ANGENOMMEN") "AKTIVIERT" else "DEAKTIVIERT"
            if (aktion == "ANGEBOT_ANGENOMMEN" && updatedDto != null) {
                mailNotificationService.sendVertragReaktiviertMail(updatedDto)
            }
            ResponseEntity.ok(
                KuendigungResponse(
                    processInstanceKey = result.processInstanceKey,
                    processId = rueckgewinnungProcessId,
                    vertragId = id,
                    aktion = aktion,
                    kuendigungsgrund = kuendigungsgrund,
                    vertragsstatus = vertrag.status?.name ?: "AKTIVIERT",
                    erwarteterStatus = erwarteterStatus,
                    treuerabattAngewendet = updatedDto?.treuerabattAngewendet ?: vertrag.treuerabattAngewendet,
                    berechneteJahrespraemie = updatedDto?.berechneteJahrespraemie ?: vertrag.berechneteJahrespraemie,
                    monatsbeitrag = updatedDto?.monatsbeitrag
                )
            )
        } catch (ex: Exception) {
            logger.error("Fehler beim Starten von {} für Vertrag {}", rueckgewinnungProcessId, id, ex)
            ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(
                AntragErrorResponse(
                    "Camunda 8 konnte den Prozess $rueckgewinnungProcessId nicht starten: ${ex.message ?: "Verbindungsfehler"}"
                )
            )
        }
    }

    @GetMapping("/vertraege/{id}/police.pdf", produces = [MediaType.APPLICATION_PDF_VALUE])
    fun downloadPolicePdf(@PathVariable id: Long): ResponseEntity<ByteArray> {
        val vertragDto = try {
            vertragService.get(id)
        } catch (_: NotFoundException) {
            return ResponseEntity.notFound().build()
        }
        val pdfBytes = mailNotificationService.generatePolicePdf(vertragDto)
        return ResponseEntity.ok()
            .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"Police_Vertrag_${id}.pdf\"")
            .contentType(MediaType.APPLICATION_PDF)
            .body(pdfBytes)
    }

    private fun Vertrag.toUebersichtItem(): VertragUebersichtItem = VertragUebersichtItem(
        vertragsId = id ?: 0L,
        processInstanceKey = processInstanceKey,
        vertragsstatus = status?.name ?: "IN_PRUEFUNG",
        kundennummer = kundennummer?.kundennummer,
        vorname = kundennummer?.vorname,
        nachname = kundennummer?.nachname,
        email = kundennummer?.email,
        sparteKey = sparteKey,
        sparteName = tarif?.versicherungssparte?.name,
        tarifName = tarif?.tarifName,
        tarifvariante = tarif?.tarifvariante,
        grundpraemieMonatlich = tarif?.grundpraemieMonatlich,
        basisJahrespraemie = basisJahrespraemie,
        dmnZuschlagJahrEuro = dmnZuschlagJahrEuro,
        berechneteJahrespraemie = berechneteJahrespraemie,
        monatsbeitrag = berechneteJahrespraemie
            ?.divide(BigDecimal("12"), 2, RoundingMode.HALF_UP)
            ?: tarif?.grundpraemieMonatlich,
        treuerabattAngewendet = treuerabattAngewendet,
        deckungssumme = tarif?.deckungssumme,
        zahlungsweise = zahlungsweise?.name,
        schufaBonitaetsScore = schufaBonitaetsScore,
        schufaDokumentName = schufaDokumentName,
        schufaAusstellungsdatum = schufaAusstellungsdatum,
        schufaNegativmerkmale = schufaNegativmerkmale,
        schufaKorrekturHinweis = schufaKorrekturHinweis,
        bonitaetAbweichungHinweis = bonitaetAbweichungHinweis,
        ablehnungsgrund = effectiveAblehnungsgrund(),
        pruefnotiz = pruefnotiz
    )

    private fun Vertrag.effectiveAblehnungsgrund(): String? {
        val stored = ablehnungsgrund?.trim()?.ifBlank { null }
        if (stored != null) return stored
        if (status != VertragsStatus.ABGELEHNT) return null
        val score = schufaBonitaetsScore
        return if (score != null && score < 50) {
            "Automatische Ablehnung nach Risikoprüfung: Bonitätsscore ($score %) unterhalb des erforderlichen Mindestwerts."
        } else {
            "Ablehnung nach Prüfung der Annahmerichtlinien."
        }
    }

    private fun findOpenWiderrufUserTaskKey(processInstanceKey: Long): Long? {
        return runCatching {
            val base = camundaRestAddress.trimEnd('/')
            val payload = """{"filter":{"state":"CREATED","processInstanceKey":"$processInstanceKey","elementId":"Activity_0jkkech"}}"""
            val request = HttpRequest.newBuilder()
                .uri(URI.create("$base/v2/user-tasks/search"))
                .timeout(Duration.ofSeconds(2))
                .header("Authorization", camundaBasicAuthHeader())
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(payload, StandardCharsets.UTF_8))
                .build()
            val response = httpClient.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8))
            if (response.statusCode() !in 200..299 || response.body().isNullOrBlank()) return null
            val parsed = jsonParser.parseMap(response.body())
            val items = parsed["items"] as? List<*> ?: return null
            val match = items
                .mapNotNull { it as? Map<*, *> }
                .firstOrNull { it["elementId"]?.toString() == "Activity_0jkkech" }
                ?: return null
            (match["userTaskKey"] ?: match["key"])?.toString()?.toLongOrNull()
        }.getOrNull()
    }

    private fun completeCamundaUserTask(userTaskKey: Long, variables: Map<String, Any>): Boolean {
        return runCatching {
            val base = camundaRestAddress.trimEnd('/')
            val body = jsonMapper.writeValueAsString(mapOf("variables" to variables))
            val request = HttpRequest.newBuilder()
                .uri(URI.create("$base/v2/user-tasks/$userTaskKey/completion"))
                .timeout(Duration.ofSeconds(4))
                .header("Authorization", camundaBasicAuthHeader())
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body, StandardCharsets.UTF_8))
                .build()
            val response = httpClient.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8))
            response.statusCode() in 200..299
        }.getOrDefault(false)
    }

    private fun fetchCamundaInstance(processInstanceKey: Long): CamundaInstanceInfo? {
        return try {
            val base = camundaRestAddress.trimEnd('/')
            val request = HttpRequest.newBuilder()
                .uri(URI.create("$base/v2/process-instances/$processInstanceKey"))
                .timeout(Duration.ofSeconds(2))
                .header("Authorization", camundaBasicAuthHeader())
                .GET()
                .build()
            val response = httpClient.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8))
            if (response.statusCode() !in 200..299 || response.body().isNullOrBlank()) {
                return null
            }
            val map = jsonParser.parseMap(response.body())
            CamundaInstanceInfo(
                state = map["state"]?.toString() ?: "ACTIVE",
                hasIncident = map["hasIncident"] as? Boolean ?: false,
                startDate = map["startDate"]?.toString(),
                endDate = map["endDate"]?.toString()
            )
        } catch (ex: Exception) {
            logger.debug("Camunda v2 Instanzabfrage fuer {} fehlgeschlagen: {}", processInstanceKey, ex.message)
            null
        }
    }

    private fun fetchVertragIdFromCamundaVariables(processInstanceKey: Long): Long? {
        return try {
            val base = camundaRestAddress.trimEnd('/')
            val payload = """{"filter":{"processInstanceKey":"$processInstanceKey"}}"""
            val request = HttpRequest.newBuilder()
                .uri(URI.create("$base/v2/variables/search"))
                .timeout(Duration.ofSeconds(2))
                .header("Authorization", camundaBasicAuthHeader())
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(payload, StandardCharsets.UTF_8))
                .build()
            val response = httpClient.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8))
            if (response.statusCode() !in 200..299 || response.body().isNullOrBlank()) {
                return null
            }
            val parsed = jsonParser.parseMap(response.body())
            val items = parsed["items"] as? List<*> ?: return null
            for (item in items) {
                val entry = item as? Map<*, *> ?: continue
                if (entry["name"]?.toString() != "Vertrag") continue
                val rawValue = entry["value"]?.toString() ?: continue
                val vertragMap = jsonParser.parseMap(rawValue)
                val idNum = vertragMap["id"]?.toString()?.toLongOrNull()
                if (idNum != null) return idNum
            }
            null
        } catch (ex: Exception) {
            logger.debug("Camunda v2 Variablenabfrage fuer {} fehlgeschlagen: {}", processInstanceKey, ex.message)
            null
        }
    }

    private fun camundaBasicAuthHeader(): String {
        val token = Base64.getEncoder().encodeToString("demo:demo".toByteArray(StandardCharsets.UTF_8))
        return "Basic $token"
    }

    private fun calculateAge(rawDate: String): Int? {
        val parsed = listOf(
            DateTimeFormatter.ISO_LOCAL_DATE,
            DateTimeFormatter.ofPattern("dd.MM.yyyy")
        ).firstNotNullOfOrNull { formatter ->
            try {
                LocalDate.parse(rawDate, formatter)
            } catch (_: DateTimeParseException) {
                null
            }
        } ?: return null

        val today = LocalDate.now()
        if (parsed.isAfter(today)) {
            return null
        }
        return Period.between(parsed, today).years
    }

    private fun extractVorerkrankungenList(request: AntragRequest): List<String> {
        request.vorerkrankungenListe?.filter { it.isNotBlank() }?.let {
            if (it.isNotEmpty()) return it.map { v -> v.trim() }
        }
        return when (val raw = request.vorerkrankungen) {
            is Collection<*> -> raw.mapNotNull { it?.toString()?.trim()?.ifBlank { null } }
            is String -> raw.split(",").mapNotNull { item ->
                val clean = item.trim()
                if (clean.isBlank() || clean.equals("false", true) || clean.equals("true", true)) null else clean
            }
            else -> emptyList()
        }
    }

    private fun normalizeSparteKey(sparteEingabe: String, tarifName: String?): String {
        val s = "${sparteEingabe.trim()} ${tarifName.orEmpty().trim()}".lowercase()
        return when {
            s.contains("kfz") || s.contains("auto") || s.contains("fahrzeug") || s.contains("kasko") -> "KFZ"
            s.contains("hausrat") -> "HAUSRAT"
            s.contains("privathaftpflicht") || s.contains("haftpflicht") || s.contains("phv") -> "PRIVATHAFTPFLICHT"
            s.contains("pflege") -> "pflegezusatz"
            s.contains("zahn") -> "zahnzusatz"
            else -> "zahnzusatz"
        }
    }

    private fun inferSparteFromTarif(tarifName: String?): String? {
        val lower = tarifName?.lowercase() ?: return null
        return when {
            lower.contains("kfz") -> "KFZ"
            lower.contains("hausrat") -> "HAUSRAT"
            lower.contains("haftpflicht") -> "PRIVATHAFTPFLICHT"
            lower.contains("pflege") -> "pflegezusatz"
            lower.contains("zahn") -> "zahnzusatz"
            else -> null
        }
    }

    private fun deriveSparteKeyFromTarif(tarif: Tarif): String =
        normalizeSparteKey(tarif.versicherungssparte?.name.orEmpty(), tarif.tarifName)

    private fun resolveSparte(eingabe: String): Versicherungssparte? {
        val numericId = eingabe.toLongOrNull()
        if (numericId != null) {
            return versicherungssparteRepository.findById(numericId).orElse(null)
        }

        val alleSparten = versicherungssparteRepository.findAll()
        val exactMatch = alleSparten.firstOrNull {
            it.name?.trim().equals(eingabe, ignoreCase = true)
        }
        if (exactMatch != null) {
            return exactMatch
        }

        return alleSparten.firstOrNull { sparte ->
            val candidate = sparte.name?.trim().orEmpty()
            candidate.isNotBlank() && (
                eingabe.contains(candidate, ignoreCase = true) ||
                    candidate.contains(eingabe, ignoreCase = true)
                )
        }
    }

    private fun resolveTarif(
        sparteId: Long,
        sparteKey: String,
        tarifID: Long?,
        tarifName: String?,
        tarifvariante: String?
    ): Tarif? {
        if (tarifID != null) {
            return tarifRepository.findById(tarifID).orElse(null)
        }

        val spartenTarife = tarifRepository.findByVersicherungssparteId(sparteId)
            .ifEmpty { tarifRepository.findAll() }

        val cleanName = tarifName?.trim().orEmpty()
        val cleanVariante = tarifvariante?.trim().orEmpty()

        if (cleanName.isNotBlank() && cleanVariante.isNotBlank()) {
            val exactBoth = spartenTarife.firstOrNull {
                it.tarifName.equals(cleanName, ignoreCase = true) &&
                    it.tarifvariante.equals(cleanVariante, ignoreCase = true)
            }
            if (exactBoth != null) return exactBoth
        }

        if (cleanName.isNotBlank()) {
            val byName = spartenTarife.firstOrNull {
                it.tarifName.equals(cleanName, ignoreCase = true)
            }
            if (byName != null) return byName
        }

        val preferredDefaultName = when (sparteKey) {
            "zahnzusatz" -> "Zahnzusatz Direkt"
            "pflegezusatz" -> "Pflegezusatz Direkt"
            "HAUSRAT" -> "Hausrat Direkt"
            "PRIVATHAFTPFLICHT" -> "Privathaftpflicht Direkt"
            "KFZ" -> if (cleanVariante.equals("KFZ_VOLLKASKO", true)) "KFZ-Vollkasko"
                else if (cleanVariante.equals("KFZ_TEILKASKO", true)) "KFZ-Teilkasko"
                else "KFZ-Haftpflicht"
            else -> null
        }
        if (preferredDefaultName != null && cleanName.isBlank()) {
            spartenTarife.firstOrNull { it.tarifName.equals(preferredDefaultName, ignoreCase = true) }
                ?.let { return it }
        }

        return if (cleanName.isBlank()) spartenTarife.firstOrNull() else null
    }

    private fun storeCachedNachweis(result: SchufaExtraktionResult): String {
        val now = Instant.now()
        val cutoff = now.minus(NACHWEIS_CACHE_TTL)
        nachweisCache.entries.removeIf { it.value.createdAt.isBefore(cutoff) }
        if (nachweisCache.size >= MAX_NACHWEIS_CACHE_ENTRIES) {
            val oldestKey = nachweisCache.entries.minByOrNull { it.value.createdAt }?.key
            if (oldestKey != null) nachweisCache.remove(oldestKey)
        }
        val token = UUID.randomUUID().toString()
        nachweisCache[token] = CachedNachweis(result = result.copy(nachweisToken = token), createdAt = now)
        return token
    }

    private fun lookupCachedNachweis(token: String): SchufaExtraktionResult? {
        val entry = nachweisCache[token] ?: return null
        if (entry.createdAt.isBefore(Instant.now().minus(NACHWEIS_CACHE_TTL))) {
            nachweisCache.remove(token)
            return null
        }
        return entry.result
    }

    private fun putIfNotBlank(map: MutableMap<String, Any>, key: String, value: String?) {
        val trimmed = value?.trim()
        if (!trimmed.isNullOrBlank()) {
            map[key] = trimmed
        }
    }

    companion object {
        private const val WIDERRUF_WINDOW_SECONDS = 30L
        private const val MAX_SCHUFA_PDF_BYTES = 5L * 1024L * 1024L
        private val NACHWEIS_CACHE_TTL: Duration = Duration.ofMinutes(30)
        private const val MAX_NACHWEIS_CACHE_ENTRIES = 100

        private fun normalizeTextToken(raw: String?): String =
            raw?.trim()?.replace(Regex("\\s+"), " ")?.lowercase().orEmpty()

        fun evaluateIdentityCheck(
            antragVorname: String,
            antragNachname: String,
            antragGeburtsdatum: String,
            dokumentName: String?,
            pdfVorname: String?,
            pdfNachname: String?,
            pdfGeburtsdatum: String?,
            korrekturHinweis: String?
        ): IdentityCheckOutcome {
            val hasDocument = !dokumentName.isNullOrBlank() ||
                !pdfVorname.isNullOrBlank() ||
                !pdfNachname.isNullOrBlank() ||
                !pdfGeburtsdatum.isNullOrBlank()

            val abweichungen = mutableListOf<String>()

            if (hasDocument) {
                val cleanAntragVorname = antragVorname.trim().replace(Regex("\\s+"), " ")
                val cleanAntragNachname = antragNachname.trim().replace(Regex("\\s+"), " ")
                val cleanPdfVorname = pdfVorname?.trim()?.replace(Regex("\\s+"), " ").orEmpty()
                val cleanPdfNachname = pdfNachname?.trim()?.replace(Regex("\\s+"), " ").orEmpty()

                if (cleanPdfVorname.isBlank() || cleanPdfNachname.isBlank()) {
                    abweichungen += "Name im Bonitätsnachweis konnte nicht eindeutig verifiziert werden (Antrag: '$cleanAntragVorname $cleanAntragNachname')"
                } else if (
                    normalizeTextToken(cleanAntragVorname) != normalizeTextToken(cleanPdfVorname) ||
                    normalizeTextToken(cleanAntragNachname) != normalizeTextToken(cleanPdfNachname)
                ) {
                    abweichungen += "Namensabweichung: Antrag '$cleanAntragVorname $cleanAntragNachname' vs. Nachweis '$cleanPdfVorname $cleanPdfNachname'"
                }

                val antragIsoDate = SchufaPdfParserService.normalizeIsoDate(antragGeburtsdatum)
                val pdfIsoDate = SchufaPdfParserService.normalizeIsoDate(pdfGeburtsdatum)
                val antragDateDisplay = SchufaPdfParserService.formatDeDate(antragIsoDate ?: antragGeburtsdatum)
                if (pdfIsoDate == null) {
                    abweichungen += "Geburtsdatum im Bonitätsnachweis nicht erkannt (Antrag: '$antragDateDisplay')"
                } else if (antragIsoDate != null && antragIsoDate != pdfIsoDate) {
                    val pdfDateDisplay = SchufaPdfParserService.formatDeDate(pdfIsoDate)
                    abweichungen += "Geburtsdatumsabweichung: Antrag '$antragDateDisplay' vs. Nachweis '$pdfDateDisplay'"
                }
            }

            val hasKorrektur = !korrekturHinweis.isNullOrBlank()
            return IdentityCheckOutcome(
                manuellePruefungErforderlich = abweichungen.isNotEmpty() || hasKorrektur,
                bonitaetAbweichungHinweis = abweichungen.joinToString(" · ").ifBlank { null }
            )
        }
    }
}
