package de.thkoeln.bpalab.kundendatensystem.versicherung.api

import io.camunda.client.CamundaClient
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
    val status: String
)

@RestController
@RequestMapping("/api/antrag")
// Erlaubt eurer zukünftigen Website (z. B. Next.js auf Port 3000) den Zugriff ohne CORS-Blockade
@CrossOrigin(origins = ["http://localhost:3000", "http://localhost:5173"])
class AntragRestController(
    private val camundaClient: CamundaClient
) {

    @PostMapping("/start")
    fun starteAntrag(@RequestBody request: AntragRequest): ResponseEntity<AntragResponse> {
        // Prozessvariablen für Camunda zusammenbauen (exakt wie in eurem BPA-C-Prozess)
        val variablen = mapOf(
            "vorname" to request.vorname,
            "nachname" to request.nachname,
            "geburtsdatum" to request.geburtsdatum,
            "sparte" to request.sparte,
            "mitarbeiter" to request.mitarbeiter
        )

        // Prozessinstanz in eurem lokalen Docker-Camunda starten
        val result = camundaClient
            .newCreateInstanceCommand()
            .bpmnProcessId("Uebung-BPA-C") // <-- Hier ID aus Schritt 1 eintragen!
            .latestVersion()
            .variables(variablen)
            .send()
            .join()

        return ResponseEntity.ok(
            AntragResponse(
                processInstanceKey = result.processInstanceKey,
                status = "EINGEGANGEN"
            )
        )
    }
}