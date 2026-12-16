package de.thkoeln.bpalab.kundendatensystem.versicherung.api

import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Tarif
import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Versicherungssparte
import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Vertrag
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.VertragsStatus
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.TarifRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.VersicherungssparteRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.VertragRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.MailNotificationService
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.SchufaExtraktionResult
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.SchufaPdfParserService
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.VertragService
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
import java.math.BigDecimal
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
    // Optionale Gesundheitsangaben (beide Gewicht-Keys unterstützt)
    var koerpergroesseCm: Int? = null
    var koerpergewichtKg: Double? = null
    var gewichtKg: Double? = null
    var raucher: Boolean? = null
    var vorerkrankungen: Boolean? = null
    var vorerkrankungenDetails: String? = null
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

data class AntragResponse(
    val processInstanceKey: Long,
    val status: String,
    val processId: String? = null,
    val sparteId: Long? = null,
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
    val sparteName: String? = null,
    val tarifId: Long? = null,
    val tarifName: String? = null,
    val tarifvariante: String? = null,
    val grundpraemieMonatlich: BigDecimal? = null,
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

data class VertragUebersichtItem(
    val vertragsId: Long,
    val processInstanceKey: Long? = null,
    val vertragsstatus: String,
    val kundennummer: String? = null,
    val vorname: String? = null,
    val nachname: String? = null,
    val email: String? = null,
    val sparteName: String? = null,
    val tarifName: String? = null,
    val tarifvariante: String? = null,
    val grundpraemieMonatlich: BigDecimal? = null,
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
    val erwarteterStatus: String
)

private data class PendingAntragSnapshot(
    val vorname: String,
    val nachname: String,
    val email: String?,
    val sparteName: String?,
    val tarifId: Long?,
    val tarifName: String?,
    val tarifvariante: String?,
    val grundpraemieMonatlich: BigDecimal?,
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
    private val mailNotificationService: MailNotificationService,
    @Value("\${camunda.process.onboarding-id:BPA-C-Online-Gesundheit}")
    private val onboardingProcessId: String,
    @Value("\${camunda.process.rueckgewinnung-id:BPA-C-Rueckgewinnung}")
    private val rueckgewinnungProcessId: String,
    @Value("\${camunda.client.rest-address:http://localhost:8080}")
    private val camundaRestAddress: String
) {
    private val logger = LoggerFactory.getLogger(AntragRestController::class.java)
    private val jsonParser = JsonParserFactory.getJsonParser()
    private val httpClient: HttpClient = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(2))
        .build()
    private val pendingSnapshots = ConcurrentHashMap<Long, PendingAntragSnapshot>()
    private val nachweisCache = ConcurrentHashMap<String, CachedNachweis>()

    @PostMapping("/start")
    fun starteAntrag(@RequestBody request: AntragRequest): ResponseEntity<Any> {
        val vorname = request.vorname?.trim().orEmpty()
        val nachname = request.nachname?.trim().orEmpty()
        val geburtsdatum = request.geburtsdatum?.trim().orEmpty()
        val sparteEingabe = request.sparte?.trim()?.ifBlank { null } ?: "Gesundheit"
        val mitarbeiter = request.mitarbeiter?.trim()?.ifBlank { null } ?: "SELF_SERVICE"
        val bestandskunde = request.bestandskunde ?: false

        if (vorname.isBlank() || nachname.isBlank() || geburtsdatum.isBlank()) {
            return ResponseEntity.badRequest().body(
                AntragErrorResponse("Vorname, Nachname und Geburtsdatum müssen ausgefüllt sein.")
            )
        }

        val alter = calculateAge(geburtsdatum)
            ?: return ResponseEntity.badRequest().body(
                AntragErrorResponse("Ungültiges Geburtsdatum '$geburtsdatum'. Erwartet wird YYYY-MM-DD oder DD.MM.YYYY.")
            )

        val sparteEntity = resolveSparte(sparteEingabe)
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

        val tarifEntity = resolveTarif(sparteId, request.tarifID, request.tarifName, request.tarifvariante)
        if (tarifEntity == null && (request.tarifID != null || !request.tarifName.isNullOrBlank())) {
            return ResponseEntity.badRequest().body(
                AntragErrorResponse("Kein passender Tarif gefunden (tarifID=${request.tarifID}, tarifName='${request.tarifName}').")
            )
        }

        val effectiveTarifName = tarifEntity?.tarifName ?: request.tarifName?.trim().orEmpty()
        val effectiveTarifVariante = tarifEntity?.tarifvariante ?: request.tarifvariante?.trim().orEmpty()
        val effectiveZahlungsweise = request.zahlungsweise?.trim()?.uppercase()?.ifBlank { null } ?: "MONATLICH"
        val effectiveGewicht = request.gewichtKg ?: request.koerpergewichtKg

        val cachedNachweis = request.bonitaetNachweisToken
            ?.trim()
            ?.ifBlank { null }
            ?.let { token -> lookupCachedNachweis(token) }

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
        val effectiveBonitaet = cachedNachweis?.bonitaetsScore
            ?: request.bonitaetsScore
            ?: DEFAULT_BONITAET_SCORE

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

        val strasse = request.strasse?.trim().orEmpty()
        val hausnummer = request.hausnummer?.trim().orEmpty()
        val plz = request.plz?.trim().orEmpty()
        val ort = request.ort?.trim().orEmpty()
        val anschriftComposed = listOf(
            listOf(strasse, hausnummer).filter { it.isNotBlank() }.joinToString(" "),
            listOf(plz, ort).filter { it.isNotBlank() }.joinToString(" ")
        ).filter { it.isNotBlank() }.joinToString(", ")
        val effectiveAnschrift = request.anschrift?.trim()?.ifBlank { null } ?: anschriftComposed

        val variablen = mutableMapOf<String, Any>(
            "vorname" to vorname,
            "nachname" to nachname,
            "geburtsdatum" to geburtsdatum,
            "alter" to alter,
            "sparte" to sparteId.toString(),
            "sparteName" to (sparteEntity.name ?: sparteEingabe),
            "mitarbeiter" to mitarbeiter,
            "bestandskunde" to bestandskunde,
            "bonitaetsScore" to effectiveBonitaet,
            "manuellePruefungErforderlich" to identityCheck.manuellePruefungErforderlich,
            "raucher" to (request.raucher ?: false),
            "vorerkrankungen" to (request.vorerkrankungen ?: false),
            "zahlungsweise" to effectiveZahlungsweise
        )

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

        return try {
            val result = camundaClient
                .newCreateInstanceCommand()
                .bpmnProcessId(onboardingProcessId)
                .latestVersion()
                .variables(variablen)
                .send()
                .join()

            pendingSnapshots[result.processInstanceKey] = PendingAntragSnapshot(
                vorname = vorname,
                nachname = nachname,
                email = request.email?.trim()?.ifBlank { null },
                sparteName = sparteEntity.name,
                tarifId = tarifEntity?.id,
                tarifName = effectiveTarifName.ifBlank { null },
                tarifvariante = effectiveTarifVariante.ifBlank { null },
                grundpraemieMonatlich = tarifEntity?.grundpraemieMonatlich,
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
            val derivedProcessState = camundaInfo?.state ?: if (statusName == "IN_PRUEFUNG") "ACTIVE" else "COMPLETED"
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
                    sparteName = vertrag.tarif?.versicherungssparte?.name,
                    tarifId = vertrag.tarif?.id,
                    tarifName = vertrag.tarif?.tarifName,
                    tarifvariante = vertrag.tarif?.tarifvariante,
                    grundpraemieMonatlich = vertrag.tarif?.grundpraemieMonatlich,
                    deckungssumme = vertrag.tarif?.deckungssumme,
                    zahlungsweise = vertrag.zahlungsweise?.name,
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
                    sparteName = snapshot?.sparteName,
                    tarifId = snapshot?.tarifId,
                    tarifName = snapshot?.tarifName,
                    tarifvariante = snapshot?.tarifvariante,
                    grundpraemieMonatlich = snapshot?.grundpraemieMonatlich,
                    deckungssumme = snapshot?.deckungssumme,
                    zahlungsweise = snapshot?.zahlungsweise
                )
            )
        }

        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(
            AntragErrorResponse("Kein Vorgang mit der Vorgangs-ID $processInstanceKey gefunden.")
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
    @Transactional(readOnly = true)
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

        val aktion = request?.aktion?.trim()?.uppercase()?.ifBlank { null } ?: "KUENDIGEN"
        if (aktion != "ANGEBOT_ANGENOMMEN" && aktion != "KUENDIGEN") {
            return ResponseEntity.badRequest().body(
                AntragErrorResponse(
                    "Ungültige Aktion '$aktion'. Erwartet wird 'ANGEBOT_ANGENOMMEN' oder 'KUENDIGEN'."
                )
            )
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
            if (aktion == "ANGEBOT_ANGENOMMEN") {
                runCatching { vertragService.get(id) }
                    .getOrNull()
                    ?.let { mailNotificationService.sendVertragReaktiviertMail(it) }
            }
            ResponseEntity.ok(
                KuendigungResponse(
                    processInstanceKey = result.processInstanceKey,
                    processId = rueckgewinnungProcessId,
                    vertragId = id,
                    aktion = aktion,
                    kuendigungsgrund = kuendigungsgrund,
                    vertragsstatus = vertrag.status?.name ?: "AKTIVIERT",
                    erwarteterStatus = erwarteterStatus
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
        sparteName = tarif?.versicherungssparte?.name,
        tarifName = tarif?.tarifName,
        tarifvariante = tarif?.tarifvariante,
        grundpraemieMonatlich = tarif?.grundpraemieMonatlich,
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
        private const val DEFAULT_BONITAET_SCORE = 80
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
                val cleanPdfNachname = pdfPdfSafeName(cleanPdfVorname, pdfNachname)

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

        private fun pdfPdfSafeName(pdfVorname: String, rawNachname: String?): String =
            rawNachname?.trim()?.replace(Regex("\\s+"), " ").orEmpty()
    }
}
