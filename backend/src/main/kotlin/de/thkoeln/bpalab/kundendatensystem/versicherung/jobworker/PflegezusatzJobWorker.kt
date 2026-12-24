package de.thkoeln.bpalab.kundendatensystem.versicherung.jobworker

import de.thkoeln.bpalab.kundendatensystem.versicherung.model.PflegeVersorgungsart
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.PflegegradStatus
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.PflegezusatzDetailsDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.PflegezusatzDetailsService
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
class PflegezusatzJobWorker(
    private val camundaClient: CamundaClient,
    private val pflegezusatzDetailsService: PflegezusatzDetailsService,
    @Value("\${jobworker.savePflegezusatzDetailsJobType:savePflegezusatzDetailsBPA-C}")
    private val savePflegezusatzDetailsJobType: String
) {
    private val logger = LoggerFactory.getLogger(PflegezusatzJobWorker::class.java)

    init {
        logger.info("Starting PflegezusatzJobWorker...")
        runCatching {
            camundaClient.newTopologyRequest().send().join()
            camundaClient.newWorker()
                .jobType(savePflegezusatzDetailsJobType)
                .handler(SavePflegezusatzDetailsJobHandler(pflegezusatzDetailsService))
                .timeout(Duration.ofSeconds(10).toMillis())
                .open()
            logger.info("Worker <{}> opened", savePflegezusatzDetailsJobType)
        }.onFailure { err ->
            logger.warn("PflegezusatzJobWorker konnte noch nicht geöffnet werden: {}", err.message)
        }
    }
}

class SavePflegezusatzDetailsJobHandler(
    private val pflegezusatzDetailsService: PflegezusatzDetailsService
) : JobHandler {
    private val logger = LoggerFactory.getLogger(SavePflegezusatzDetailsJobHandler::class.java)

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
        val existingId = parseId(variablesOut["pflegezusatzDetailsId"])
        val detailsId = if (existingId == null) {
            pflegezusatzDetailsService.create(detailsDTO)
        } else {
            pflegezusatzDetailsService.update(existingId, detailsDTO)
            existingId
        }

        variablesOut["pflegezusatzDetailsId"] = detailsId
        variablesOut["pflegegradStatus"] = detailsDTO.pflegegradStatus?.name
        variablesOut["einschraenkungenAlltag"] = detailsDTO.einschraenkungenAlltag
        variablesOut["einschraenkungenDetails"] = detailsDTO.einschraenkungenDetails
        variablesOut["schwerbehindertenausweis"] = detailsDTO.schwerbehindertenausweis
        variablesOut["fruehererAntragAbgelehnt"] = detailsDTO.fruehererAntragAbgelehnt
        variablesOut["vorversicherungPflegeVorhanden"] = detailsDTO.vorversicherungPflegeVorhanden
        variablesOut["versorgungsart"] = detailsDTO.versorgungsart?.name
        variablesOut["gewuenschteMonatsrente"] = detailsDTO.gewuenschteMonatsrente
        variablesOut["gewuenschterTagessatz"] = detailsDTO.gewuenschterTagessatz
        variablesOut["dynamikAktiv"] = detailsDTO.dynamikAktiv
        return variablesOut
    }

    private fun mapToDTO(variables: Map<String, Any?>): PflegezusatzDetailsDTO {
        val einschraenkungenAlltag = parseBoolean(
            variables["einschraenkungenAlltag"],
            "einschraenkungenAlltag"
        )
        return PflegezusatzDetailsDTO().apply {
            pflegegradStatus = parseEnum<PflegegradStatus>(variables["pflegegradStatus"], "pflegegradStatus")
            this.einschraenkungenAlltag = einschraenkungenAlltag
            einschraenkungenDetails = if (einschraenkungenAlltag) {
                parseString(variables["einschraenkungenDetails"])
            } else {
                null
            }
            schwerbehindertenausweis =
                parseBoolean(variables["schwerbehindertenausweis"], "schwerbehindertenausweis")
            fruehererAntragAbgelehnt =
                parseBoolean(variables["fruehererAntragAbgelehnt"], "fruehererAntragAbgelehnt")
            vorversicherungPflegeVorhanden =
                parseBoolean(variables["vorversicherungPflegeVorhanden"], "vorversicherungPflegeVorhanden")
            versorgungsart = parseEnum<PflegeVersorgungsart>(variables["versorgungsart"], "versorgungsart")
            gewuenschteMonatsrente =
                parseNonNegativeAmount(variables["gewuenschteMonatsrente"], "gewuenschteMonatsrente")
            gewuenschterTagessatz =
                parseNonNegativeAmount(variables["gewuenschterTagessatz"], "gewuenschterTagessatz")
            dynamikAktiv = parseBoolean(variables["dynamikAktiv"], "dynamikAktiv")
        }
    }

    private inline fun <reified T : Enum<T>> parseEnum(value: Any?, name: String): T? {
        val raw = value?.toString()?.trim()?.takeIf { it.isNotEmpty() } ?: return null
        return enumValues<T>().firstOrNull { it.name.equals(raw, ignoreCase = true) }
            ?: throw IllegalArgumentException("Invalid value for '$name': $value")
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

    private fun parseNonNegativeAmount(value: Any?, name: String): BigDecimal? {
        if (value == null || value.toString().isBlank()) return null
        val amount = when (value) {
            is BigDecimal -> value
            is Number -> value.toString().toBigDecimalOrNull()
            is String -> value.trim().replace(",", ".").toBigDecimalOrNull()
            else -> null
        } ?: throw IllegalArgumentException("Invalid amount for '$name': $value")
        require(amount.signum() >= 0) { "Amount for '$name' must not be negative: $value" }
        return amount
    }

    private fun parseString(value: Any?): String? =
        value?.toString()?.trim()?.takeIf { it.isNotEmpty() }

    private fun parseId(value: Any?): Long? {
        if (value == null) return null
        return value.toString().trim().toLongOrNull()?.takeIf { it > 0 }
            ?: throw IllegalArgumentException("Invalid positive pflegezusatzDetailsId: $value")
    }
}
