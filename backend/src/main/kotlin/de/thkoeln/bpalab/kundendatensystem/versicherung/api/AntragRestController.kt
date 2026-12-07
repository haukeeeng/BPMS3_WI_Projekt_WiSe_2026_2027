package de.thkoeln.bpalab.kundendatensystem.versicherung.api

import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Versicherungssparte
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.VersicherungssparteRepository
import io.camunda.client.CamundaClient
import org.slf4j.LoggerFactory
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.*

// 1. Das Datenpaket, das eure Website später als JSON schickt
data class AntragRequest(
    val vorname: String,
    val nachname: String,
    val geburtsdatum: String,
    val sparte: String,
    val mitarbeiter: String = "SELF_SERVICE" // Default für Kunden-Self-Service
)

// 2. Die Antwort, die an eure Website zurückgeht (für den Live-Tracker)
data class AntragResponse(
    val processInstanceKey: Long,
    val status: String,
    val sparteId: Long? = null,
    val sparteName: String? = null
)

data class AntragErrorResponse(
    val error: String
)

@RestController
@RequestMapping("/api/antrag")
// Erlaubt eurer zukünftigen Website (z. B. Next.js auf Port 3000) den Zugriff ohne CORS-Blockade
@CrossOrigin(origins = ["http://localhost:3000", "http://localhost:5173"])
class AntragRestController(
    private val camundaClient: CamundaClient,
    private val versicherungssparteRepository: VersicherungssparteRepository
) {
    private val logger = LoggerFactory.getLogger(AntragRestController::class.java)

    @PostMapping("/start")
    fun starteAntrag(@RequestBody request: AntragRequest): ResponseEntity<Any> {
        val vorname = request.vorname.trim()
        val nachname = request.nachname.trim()
        val geburtsdatum = request.geburtsdatum.trim()
        val sparteEingabe = request.sparte.trim()
        val mitarbeiter = request.mitarbeiter.trim().ifBlank { "SELF_SERVICE" }

        if (vorname.isBlank() || nachname.isBlank() || geburtsdatum.isBlank() || sparteEingabe.isBlank()) {
            return ResponseEntity.badRequest().body(
                AntragErrorResponse("Vorname, Nachname, Geburtsdatum und Sparte müssen ausgefüllt sein.")
            )
        }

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

        // Prozessvariablen für Camunda zusammenbauen (exakt wie in eurem BPA-C-Prozess)
        // Wichtig: CreateVertragJobHandler erwartet "sparte" als numerische DB-ID im String-Format.
        val variablen = mapOf(
            "vorname" to vorname,
            "nachname" to nachname,
            "geburtsdatum" to geburtsdatum,
            "sparte" to sparteId.toString(),
            "mitarbeiter" to mitarbeiter
        )

        return try {
            val result = camundaClient
                .newCreateInstanceCommand()
                .bpmnProcessId("Uebung-BPA-C")
                .latestVersion()
                .variables(variablen)
                .send()
                .join()

            ResponseEntity.ok(
                AntragResponse(
                    processInstanceKey = result.processInstanceKey,
                    status = "EINGEGANGEN",
                    sparteId = sparteId,
                    sparteName = sparteEntity.name
                )
            )
        } catch (ex: Exception) {
            logger.error("Fehler beim Starten von Uebung-BPA-C", ex)
            ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(
                AntragErrorResponse(
                    "Camunda 8 konnte den Prozess Uebung-BPA-C nicht starten: ${ex.message ?: "Verbindungsfehler"}"
                )
            )
        }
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
}