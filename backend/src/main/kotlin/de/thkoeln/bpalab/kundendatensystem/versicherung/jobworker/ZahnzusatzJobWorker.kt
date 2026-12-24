package de.thkoeln.bpalab.kundendatensystem.versicherung.jobworker

import de.thkoeln.bpalab.kundendatensystem.versicherung.model.ZahnzusatzDetailsDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.ZahnzusatzDetailsService
import io.camunda.client.CamundaClient
import io.camunda.client.api.response.ActivatedJob
import io.camunda.client.api.worker.JobClient
import io.camunda.client.api.worker.JobHandler
import org.slf4j.LoggerFactory
import org.springframework.beans.factory.annotation.Value
import org.springframework.stereotype.Component
import java.math.BigDecimal
import java.time.Duration

@Component
class ZahnzusatzJobWorker(
    private val camundaClient: CamundaClient,
    private val zahnzusatzDetailsService: ZahnzusatzDetailsService,
    @Value("\${jobworker.saveZahnzusatzDetailsJobType:saveZahnzusatzDetailsBPA-C}")
    private val saveZahnzusatzDetailsJobType: String
) {
    private val logger = LoggerFactory.getLogger(ZahnzusatzJobWorker::class.java)

    init {
        logger.info("Starting ZahnzusatzJobWorker...")
        runCatching {
            camundaClient.newTopologyRequest().send().join()
            camundaClient.newWorker()
                .jobType(saveZahnzusatzDetailsJobType)
                .handler(SaveZahnzusatzDetailsJobHandler(zahnzusatzDetailsService))
                .timeout(Duration.ofSeconds(10).toMillis())
                .open()
            logger.info("Worker <{}> opened", saveZahnzusatzDetailsJobType)
        }.onFailure { err ->
            logger.warn("ZahnzusatzJobWorker konnte noch nicht geöffnet werden: {}", err.message)
        }
    }
}

class SaveZahnzusatzDetailsJobHandler(
    private val zahnzusatzDetailsService: ZahnzusatzDetailsService
) : JobHandler {
    private val logger = LoggerFactory.getLogger(SaveZahnzusatzDetailsJobHandler::class.java)

    override fun handle(client: JobClient, job: ActivatedJob) {
        logger.info("Job handled {}", job.type)
        val variablesOut = mutableMapOf<String, Any?>().apply {
            putAll(job.variablesAsMap)
        }.let(::processVariables)

        client.newCompleteCommand(job.key)
            .variables(variablesOut)
            .send()
            .join()
    }

    internal fun processVariables(variablesOut: MutableMap<String, Any?>): MutableMap<String, Any?> {
        val detailsDTO = mapToDTO(variablesOut)
        val existingId = parseId(variablesOut["zahnzusatzDetailsId"])
        val detailsId = if (existingId == null) {
            zahnzusatzDetailsService.create(detailsDTO)
        } else {
            zahnzusatzDetailsService.update(existingId, detailsDTO)
            existingId
        }

        variablesOut["zahnzusatzDetailsId"] = detailsId
        variablesOut["fehlendeZaehneAnzahl"] = detailsDTO.fehlendeZaehneAnzahl
        variablesOut["vorhandenerZahnersatzAnzahl"] = detailsDTO.vorhandenerZahnersatzAnzahl
        variablesOut["zahnersatzErneuerungsbeduerftig"] = detailsDTO.zahnersatzErneuerungsbeduerftig
        variablesOut["angerateneBehandlungen"] = detailsDTO.angerateneBehandlungen
        variablesOut["angerateneBehandlungenDetails"] = detailsDTO.angerateneBehandlungenDetails
        variablesOut["zahnfehlstellungenVorhanden"] = detailsDTO.zahnfehlstellungenVorhanden
        variablesOut["kieferorthopaedieGeplant"] = detailsDTO.kieferorthopaedieGeplant
        variablesOut["laufendeBehandlung"] = detailsDTO.laufendeBehandlung
        variablesOut["gewuenschterErstattungssatzProzent"] = detailsDTO.gewuenschterErstattungssatzProzent
        variablesOut["knirscherschieneVerordnet"] = detailsDTO.knirscherschieneVerordnet
        variablesOut["parodontoseBehandlung"] = detailsDTO.parodontoseBehandlung
        return variablesOut
    }

    private fun mapToDTO(variables: Map<String, Any?>): ZahnzusatzDetailsDTO {
        val angerateneBehandlungen = parseBoolean(
            variables["angerateneBehandlungen"],
            "angerateneBehandlungen"
        )
        return ZahnzusatzDetailsDTO().apply {
            fehlendeZaehneAnzahl = parseNonNegativeInteger(
                variables["fehlendeZaehneAnzahl"],
                "fehlendeZaehneAnzahl"
            )
            vorhandenerZahnersatzAnzahl = parseNonNegativeInteger(
                variables["vorhandenerZahnersatzAnzahl"],
                "vorhandenerZahnersatzAnzahl"
            )
            zahnersatzErneuerungsbeduerftig = parseBoolean(
                variables["zahnersatzErneuerungsbeduerftig"],
                "zahnersatzErneuerungsbeduerftig"
            )
            this.angerateneBehandlungen = angerateneBehandlungen
            angerateneBehandlungenDetails = if (angerateneBehandlungen) {
                parseString(variables["angerateneBehandlungenDetails"])
            } else {
                null
            }
            zahnfehlstellungenVorhanden = parseBoolean(
                variables["zahnfehlstellungenVorhanden"],
                "zahnfehlstellungenVorhanden"
            )
            kieferorthopaedieGeplant = parseBoolean(
                variables["kieferorthopaedieGeplant"],
                "kieferorthopaedieGeplant"
            )
            laufendeBehandlung = parseBoolean(variables["laufendeBehandlung"], "laufendeBehandlung")
            gewuenschterErstattungssatzProzent = parseErstattungssatz(
                variables["gewuenschterErstattungssatzProzent"]
            )
            knirscherschieneVerordnet = parseBoolean(
                variables["knirscherschieneVerordnet"],
                "knirscherschieneVerordnet"
            )
            parodontoseBehandlung = parseBoolean(
                variables["parodontoseBehandlung"],
                "parodontoseBehandlung"
            )
        }
    }

    private fun parseBoolean(value: Any?, name: String): Boolean = when (value) {
        null -> false
        is Boolean -> value
        is Number -> when (value.toString()) {
            "1", "1.0" -> true
            "0", "0.0" -> false
            else -> throw IllegalArgumentException("Invalid boolean value for '$name': $value")
        }
        is String -> when (value.trim().lowercase()) {
            "", "false", "0", "no" -> false
            "true", "1", "yes" -> true
            else -> throw IllegalArgumentException("Invalid boolean value for '$name': $value")
        }
        else -> throw IllegalArgumentException("Invalid boolean value for '$name': $value")
    }

    private fun parseNonNegativeInteger(value: Any?, name: String): Int? {
        if (value == null || value.toString().isBlank()) return null
        val integer = when (value) {
            is Number -> runCatching { BigDecimal(value.toString()).intValueExact() }.getOrNull()
            is String -> value.trim().toBigDecimalOrNull()?.let {
                runCatching { it.intValueExact() }.getOrNull()
            }
            else -> null
        } ?: throw IllegalArgumentException("Invalid integer value for '$name': $value")
        require(integer >= 0) { "Value for '$name' must not be negative: $value" }
        return integer
    }

    private fun parseErstattungssatz(value: Any?): String? {
        val raw = value?.toString()?.trim()?.takeIf { it.isNotEmpty() } ?: return null
        return raw.takeIf { it in setOf("70", "80", "90", "100") }
            ?: throw IllegalArgumentException("Invalid gewuenschterErstattungssatzProzent: $value")
    }

    private fun parseString(value: Any?): String? =
        value?.toString()?.trim()?.takeIf { it.isNotEmpty() }

    private fun parseId(value: Any?): Long? {
        if (value == null) return null
        return value.toString().trim().toLongOrNull()?.takeIf { it > 0 }
            ?: throw IllegalArgumentException("Invalid positive zahnzusatzDetailsId: $value")
    }
}
