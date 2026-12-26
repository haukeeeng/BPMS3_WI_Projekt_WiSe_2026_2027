package de.thkoeln.bpalab.kundendatensystem.versicherung.jobworker

import de.thkoeln.bpalab.kundendatensystem.versicherung.model.Bauartklasse
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.Gebaeudeart
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.HausratDetailsDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.Sicherheitsstandard
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.Wohnungslage
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.HausratDetailsService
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
class HausratJobWorker(
    private val camundaClient: CamundaClient,
    private val hausratDetailsService: HausratDetailsService,
    @Value("\${jobworker.saveHausratDetailsJobType:saveHausratDetailsBPA-C}")
    private val saveHausratDetailsJobType: String
) {
    private val logger = LoggerFactory.getLogger(HausratJobWorker::class.java)

    init {
        logger.info("Starting HausratJobWorker...")
        runCatching {
            camundaClient.newTopologyRequest().send().join()
            camundaClient.newWorker()
                .jobType(saveHausratDetailsJobType)
                .handler(SaveHausratDetailsJobHandler(hausratDetailsService))
                .timeout(Duration.ofSeconds(10).toMillis())
                .open()
            logger.info("Worker <{}> opened", saveHausratDetailsJobType)
        }.onFailure { err ->
            logger.warn("HausratJobWorker konnte noch nicht geöffnet werden: {}", err.message)
        }
    }
}

class SaveHausratDetailsJobHandler(
    private val hausratDetailsService: HausratDetailsService
) : JobHandler {
    private val logger = LoggerFactory.getLogger(SaveHausratDetailsJobHandler::class.java)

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
        val existingId = parseId(variablesOut["hausratDetailsId"])
        val detailsId = if (existingId == null) {
            hausratDetailsService.create(detailsDTO)
        } else {
            hausratDetailsService.update(existingId, detailsDTO)
            existingId
        }

        variablesOut["hausratDetailsId"] = detailsId
        variablesOut["wohnflaecheQm"] = detailsDTO.wohnflaecheQm
        variablesOut["gebaeudeart"] = detailsDTO.gebaeudeart?.name
        variablesOut["bauartklasse"] = detailsDTO.bauartklasse?.name
        variablesOut["wohnungslage"] = detailsDTO.wohnungslage?.name
        variablesOut["sicherheitsstandard"] = detailsDTO.sicherheitsstandard?.name
        variablesOut["vorschaedenAnzahl"] = detailsDTO.vorschadenAnzahl
        variablesOut["vorschadenAnzahl"] = detailsDTO.vorschadenAnzahl
        variablesOut["vorschaedenArt"] = detailsDTO.vorschadenArt
        variablesOut["vorschadenArt"] = detailsDTO.vorschadenArt
        variablesOut["fahrraddiebstahlAktiv"] = detailsDTO.fahrraddiebstahlAktiv
        variablesOut["fahrraddiebstahlSumme"] = detailsDTO.fahrraddiebstahlSumme
        variablesOut["elementarschaedenAktiv"] = detailsDTO.elementarschaedenAktiv
        variablesOut["glasbruchAktiv"] = detailsDTO.glasbruchAktiv
        return variablesOut
    }

    private fun mapToDTO(variables: Map<String, Any?>): HausratDetailsDTO {
        val fahrraddiebstahlAktiv = parseBoolean(variables["fahrraddiebstahlAktiv"], "fahrraddiebstahlAktiv")

        return HausratDetailsDTO().apply {
            wohnflaecheQm = parseInt(variables["wohnflaecheQm"])
            gebaeudeart = parseEnum<Gebaeudeart>(variables["gebaeudeart"])
            bauartklasse = parseEnum<Bauartklasse>(variables["bauartklasse"])
            wohnungslage = parseEnum<Wohnungslage>(variables["wohnungslage"])
            sicherheitsstandard = parseEnum<Sicherheitsstandard>(variables["sicherheitsstandard"])
            vorschadenAnzahl = parseInt(variables["vorschaedenAnzahl"] ?: variables["vorschadenAnzahl"]) ?: 0
            vorschadenArt = parseString(variables["vorschaedenArt"] ?: variables["vorschadenArt"])
            this.fahrraddiebstahlAktiv = fahrraddiebstahlAktiv
            fahrraddiebstahlSumme = if (fahrraddiebstahlAktiv) {
                parseBigDecimal(variables["fahrraddiebstahlSumme"])
            } else {
                null
            }
            elementarschaedenAktiv = parseBoolean(variables["elementarschaedenAktiv"], "elementarschaedenAktiv")
            glasbruchAktiv = parseBoolean(variables["glasbruchAktiv"], "glasbruchAktiv")
        }
    }

    private inline fun <reified T : Enum<T>> parseEnum(value: Any?): T? =
        value?.toString()?.trim()?.takeIf { it.isNotEmpty() }?.let {
            enumValues<T>().firstOrNull { enumValue -> enumValue.name.equals(it, ignoreCase = true) }
        }

    private fun parseInt(value: Any?): Int? {
        val decimal = when (value) {
            is Number -> value.toString().toBigDecimalOrNull()
            is String -> value.trim().toBigDecimalOrNull()
            else -> null
        } ?: return null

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
        is String -> when (value.trim().lowercase()) {
            "", "false" -> false
            "true" -> true
            else -> throw IllegalArgumentException("Invalid boolean value for '$name': $value")
        }
        else -> throw IllegalArgumentException("Invalid boolean value for '$name': $value")
    }

    private fun parseString(value: Any?): String? =
        value?.toString()?.trim()?.takeIf { it.isNotEmpty() }

    private fun parseId(value: Any?): Long? {
        if (value == null) return null
        return value.toString().trim().toLongOrNull()?.takeIf { it > 0 }
            ?: throw IllegalArgumentException("Invalid positive hausratDetailsId: $value")
    }
}
