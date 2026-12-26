package de.thkoeln.bpalab.kundendatensystem.versicherung.api

import de.thkoeln.bpalab.kundendatensystem.versicherung.service.MailNotificationService
import io.camunda.client.CamundaClient
import org.slf4j.LoggerFactory
import org.springframework.beans.factory.annotation.Value
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.*
import java.time.Instant

class SupportAnfrageRequest {
    var kategorie: String? = null
    var vertragId: Any? = null
    var kundenName: String? = null
    var kundenEmail: String? = null
    var nachricht: String? = null
}

data class SupportAnfrageResponse(
    val processInstanceKey: Long,
    val status: String,
    val processId: String
)

@RestController
@RequestMapping("/api/support")
@CrossOrigin(origins = ["http://localhost:3000", "http://localhost:5173"])
class SupportRestController(
    private val camundaClient: CamundaClient,
    private val mailNotificationService: MailNotificationService,
    @Value("\${camunda.process.support-id:BPA-C-Support}")
    private val supportProcessId: String
) {
    private val logger = LoggerFactory.getLogger(SupportRestController::class.java)

    @PostMapping("/anfrage")
    fun sendeAnfrage(@RequestBody request: SupportAnfrageRequest): ResponseEntity<Any> {
        val kategorie = request.kategorie?.trim().orEmpty()
        val vertragId = request.vertragId?.toString()?.trim()?.ifBlank { null }
        val kundenName = request.kundenName?.trim().orEmpty()
        val kundenEmail = request.kundenEmail?.trim().orEmpty()
        val nachricht = request.nachricht?.trim().orEmpty()

        if (kategorie.isBlank() || kundenName.isBlank() || kundenEmail.isBlank() || nachricht.isBlank()) {
            return ResponseEntity.badRequest().body(
                AntragErrorResponse(
                    "Bitte füllen Sie Kategorie, Name, E-Mail-Adresse und Nachricht vollständig aus."
                )
            )
        }

        val variablen = mutableMapOf<String, Any>(
            "ticketKategorie" to kategorie,
            "kategorie" to kategorie,
            "vertragId" to (vertragId ?: ""),
            "kundenName" to kundenName,
            "kundenEmail" to kundenEmail,
            "nachricht" to nachricht,
            "eingegangenAm" to Instant.now().toString()
        )

        return try {
            val result = camundaClient
                .newCreateInstanceCommand()
                .bpmnProcessId(supportProcessId)
                .latestVersion()
                .variables(variablen)
                .send()
                .join()

            mailNotificationService.sendSupportEingangMail(
                ticketKey = result.processInstanceKey,
                kategorie = kategorie,
                vertragId = vertragId,
                kundenName = kundenName,
                kundenEmail = kundenEmail,
                nachricht = nachricht
            )

            ResponseEntity.ok(
                SupportAnfrageResponse(
                    processInstanceKey = result.processInstanceKey,
                    status = "EINGEGANGEN",
                    processId = supportProcessId
                )
            )
        } catch (ex: Exception) {
            logger.error("Fehler beim Starten von {}", supportProcessId, ex)
            ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(
                AntragErrorResponse(
                    "Camunda 8 konnte den Support-Prozess $supportProcessId nicht starten: ${ex.message ?: "Verbindungsfehler"}"
                )
            )
        }
    }
}
