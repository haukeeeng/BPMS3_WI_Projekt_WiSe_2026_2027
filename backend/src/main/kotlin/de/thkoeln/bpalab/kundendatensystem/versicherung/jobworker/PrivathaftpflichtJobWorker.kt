package de.thkoeln.bpalab.kundendatensystem.versicherung.jobworker

import de.thkoeln.bpalab.kundendatensystem.versicherung.model.PhvTarifart
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.PrivathaftpflichtDetailsDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.PrivathaftpflichtDetailsService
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
class PrivathaftpflichtJobWorker(
    private val camundaClient: CamundaClient,
    private val privathaftpflichtDetailsService: PrivathaftpflichtDetailsService,
    @Value("\${jobworker.savePrivathaftpflichtDetailsJobType:savePrivathaftpflichtDetailsBPA-C}")
    private val savePrivathaftpflichtDetailsJobType: String
) {
    private val logger = LoggerFactory.getLogger(PrivathaftpflichtJobWorker::class.java)

    init {
        logger.info("Starting PrivathaftpflichtJobWorker...")
        runCatching {
            camundaClient.newTopologyRequest().send().join()
            camundaClient.newWorker()
                .jobType(savePrivathaftpflichtDetailsJobType)
                .handler(SavePrivathaftpflichtDetailsJobHandler(privathaftpflichtDetailsService))
                .timeout(Duration.ofSeconds(10).toMillis())
                .open()
            logger.info("Worker <{}> opened", savePrivathaftpflichtDetailsJobType)
        }.onFailure { err ->
            logger.warn("PrivathaftpflichtJobWorker konnte noch nicht geöffnet werden: {}", err.message)
        }
    }
}

class SavePrivathaftpflichtDetailsJobHandler(
    private val privathaftpflichtDetailsService: PrivathaftpflichtDetailsService
) : JobHandler {
    private val logger = LoggerFactory.getLogger(SavePrivathaftpflichtDetailsJobHandler::class.java)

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
        val existingId = parseId(variablesOut["privathaftpflichtDetailsId"])
        val detailsId = if (existingId == null) {
            privathaftpflichtDetailsService.create(detailsDTO)
        } else {
            privathaftpflichtDetailsService.update(existingId, detailsDTO)
            existingId
        }

        variablesOut["privathaftpflichtDetailsId"] = detailsId
        variablesOut["tarifart"] = detailsDTO.tarifart?.name
        variablesOut["vorversichererSchadenfrei"] = detailsDTO.vorversicherungSchadenfrei
        variablesOut["vorversicherungGekuendigt"] = detailsDTO.vorversicherungGekuendigt
        variablesOut["vorschaedenAnzahl"] = detailsDTO.vorschadenAnzahl
        variablesOut["vorschadenAnzahl"] = detailsDTO.vorschadenAnzahl
        val normalizedDamageAmount = detailsDTO.vorschadenHoehe?.toDouble() ?: 0.0
        variablesOut["vorschaedenHoehe"] = normalizedDamageAmount
        variablesOut["vorschadenHoehe"] = normalizedDamageAmount
        variablesOut["kleintiereVorhanden"] = detailsDTO.kleintiereVorhanden
        variablesOut["ehrenamtAktiv"] = detailsDTO.ehrenamtAktiv
        variablesOut["immobilienbesitz"] = detailsDTO.immobilienbesitz
        return variablesOut
    }

    private fun mapToDTO(variables: Map<String, Any?>): PrivathaftpflichtDetailsDTO =
        PrivathaftpflichtDetailsDTO().apply {
            tarifart = parseTarifart(variables["tarifart"])
            vorversicherungSchadenfrei =
                parseBoolean(variables["vorversichererSchadenfrei"], "vorversichererSchadenfrei")
            vorversicherungGekuendigt =
                parseBoolean(variables["vorversicherungGekuendigt"], "vorversicherungGekuendigt")
            vorschadenAnzahl = parseInt(variables["vorschaedenAnzahl"] ?: variables["vorschadenAnzahl"]) ?: 0
            vorschadenHoehe =
                parseBigDecimal(variables["vorschaedenHoehe"] ?: variables["vorschadenHoehe"]) ?: BigDecimal.ZERO
            kleintiereVorhanden = parseBoolean(variables["kleintiereVorhanden"], "kleintiereVorhanden")
            ehrenamtAktiv = parseBoolean(variables["ehrenamtAktiv"], "ehrenamtAktiv")
            immobilienbesitz = parseBoolean(variables["immobilienbesitz"], "immobilienbesitz")
        }

    private fun parseTarifart(value: Any?): PhvTarifart? =
        value?.toString()?.trim()?.takeIf { it.isNotEmpty() }?.let { raw ->
            enumValues<PhvTarifart>().firstOrNull { it.name.equals(raw, ignoreCase = true) }
        }

    private fun parseInt(value: Any?): Int? {
        val decimal = parseBigDecimal(value) ?: return null
        return try {
            decimal.intValueExact()
        } catch (_: ArithmeticException) {
            null
        }
    }

    private fun parseBigDecimal(value: Any?): BigDecimal? = when (value) {
        is BigDecimal -> value
        is Number -> value.toString().toBigDecimalOrNull()
        is String -> value.trim().replace(",", ".").toBigDecimalOrNull()
        else -> null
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

    private fun parseId(value: Any?): Long? {
        if (value == null) return null
        return value.toString().trim().toLongOrNull()?.takeIf { it > 0 }
            ?: throw IllegalArgumentException("Invalid positive privathaftpflichtDetailsId: $value")
    }
}
