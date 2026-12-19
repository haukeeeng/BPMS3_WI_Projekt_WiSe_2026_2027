package de.thkoeln.bpalab.kundendatensystem.versicherung.jobworker

import de.thkoeln.bpalab.kundendatensystem.versicherung.model.VertragDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.VertragsStatus
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.MitarbeiterService
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.VersicherungssparteService
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.Zahlungsweise
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.VertragService
import io.camunda.client.CamundaClient
import io.camunda.client.api.response.ActivatedJob
import io.camunda.client.api.worker.JobClient
import io.camunda.client.api.worker.JobHandler
import org.slf4j.LoggerFactory
import org.springframework.beans.factory.annotation.Value
import org.springframework.stereotype.Component
import java.time.Duration
import java.lang.Long
import java.math.BigDecimal

@Component
class VertragJobWorker(val camundaClient: CamundaClient,
                     val vertragService: VertragService,
                      val versicherungssparteService: VersicherungssparteService,
                     @Value("\${jobworker.createVertragJobType}") val jobCreateVertragName: String,
                     @Value("\${jobworker.getAllVersicherungssparteJobType}") val jobAllVersicherungsssparteName: String,

                       //Neuer Job Worker Vertrag Update
                       @Value("\${jobworker.updateVertragsstatusJobType}") val jobUpdateVertragsstatusName: String
) {
    val logger = LoggerFactory.getLogger(MitarbeiterJobWorker::class.java)
    init {
        logger.info("client starting...")
        // connection test
        camundaClient.newTopologyRequest().send().join();

        camundaClient.newWorker()
            .jobType(jobCreateVertragName)
            .handler(CreateVertragJobHandler(vertragService))
            .timeout(Duration.ofSeconds(10).toMillis())
            .open()
        logger.info("Worker <{}> opened", jobCreateVertragName)

        camundaClient.newWorker()
            .jobType(jobAllVersicherungsssparteName)
            .handler(AllVersicherungssparteJobHandler(versicherungssparteService))
            .timeout(Duration.ofSeconds(10).toMillis())
            .open()
        logger.info("Worker <{}> opened", jobAllVersicherungsssparteName)

        //neuer JobWorker Update Vertragsstatus
        camundaClient.newWorker()
            .jobType(jobUpdateVertragsstatusName)
            .handler(UpdateVertragsstatusJobHandler(vertragService))
            .timeout(Duration.ofSeconds(10).toMillis())
            .open()
        logger.info("Worker <{}> opened", jobUpdateVertragsstatusName)

    }
}

class AllVersicherungssparteJobHandler(val versicherungssparteService: VersicherungssparteService) : JobHandler {
    val logger = LoggerFactory.getLogger(AllVersicherungssparteJobHandler::class.java)

    override fun handle(client: JobClient, job: ActivatedJob) {
        logger.info("Job handled {}", job.type)
        logger.info("Variables In {}", job.variables)
        var variablesOut = job.variablesAsMap

        val allVersicherungssparte = try {
            versicherungssparteService.findAll()
        } catch (e: Exception) {
            null
        }

        var source = VertragssparteSource()
        allVersicherungssparte?.map { sparte ->
            val option = VertragssparteOption(sparte.name, Long.valueOf(sparte.id!!).toString())
            source.entry.add(option)
        }
        variablesOut.put("versicherungssparteSource", source.entry)

        client.newCompleteCommand(job.key)
            .variables(variablesOut)
            .send().join()
    }
}


class CreateVertragJobHandler(val vertragService: VertragService
                         ) : JobHandler
{
    val logger = LoggerFactory.getLogger(CreateVertragJobHandler::class.java)

    @Throws(java.lang.Exception::class)
    override fun handle(client: JobClient, job: ActivatedJob) {
        logger.info("Job handled {}", job.type)
        logger.info("Variables In {}", job.variables)
        var variablesOut = job.variablesAsMap

        var vertragDTO = VertragDTO()

        vertragDTO.kundennummer = variablesOut.getOrDefault("kundennummer", "").toString()
        variablesOut["hausratDetailsId"]?.let {
            vertragDTO.hausratDetailsId = parseHausratDetailsId(it)
        }
        variablesOut["privathaftpflichtDetailsId"]?.let {
            vertragDTO.privathaftpflichtDetailsId = parsePrivathaftpflichtDetailsId(it)
        }

        val tarifRaw = (variablesOut["tarifID"] ?: variablesOut["tarifId"] ?: variablesOut["tarif"])
            ?.toString()?.trim()
        if (!tarifRaw.isNullOrEmpty()) {
            vertragDTO.tarifID = tarifRaw.toLongOrNull()
                ?: throw IllegalArgumentException(
                    "Invalid tarifID '$tarifRaw': expected a 64-bit integer"
                )
        }
        /*
        vertragDTO.vertragssparte = Long.valueOf(
                                variablesOut.getOrDefault("sparte", "")
                                    .toString())

         */

        // Zahlungsweise optional aus Prozessvariable "zahlungsweise" übernehmen
        val zahlungsweiseRaw = variablesOut["zahlungsweise"]?.toString()?.trim()?.uppercase()
        if (!zahlungsweiseRaw.isNullOrEmpty()) {
            vertragDTO.zahlungsweise = runCatching { Zahlungsweise.valueOf(zahlungsweiseRaw) }
                .getOrNull()
        }


        //vertragDTO.status = VertragsStatus.IN_PRUEFUNG

        if (variablesOut.containsKey("Vertrag")) {
            val bestehenderVertrag = variablesOut.get("Vertrag") as? Map<*, *>
            if (bestehenderVertrag != null && bestehenderVertrag.containsKey("id")) {
                vertragDTO.id = Long.valueOf(bestehenderVertrag.get("id").toString())
            }
        }

        val praemieRaw = variablesOut["berechneteJahrespraemie"]
            ?: variablesOut["hausratJahrespraemieEuro"]
            ?: variablesOut["berechnetePraemie"]
            ?: variablesOut["phvJahrespraemieEuro"]
        if (praemieRaw != null) {
            vertragDTO.berechneteJahrespraemie = parsePraemie(praemieRaw)
        }

        val statusInput = variablesOut.getOrDefault("vertragsstatus", "IN_PRUEFUNG").toString()
        vertragDTO.status = VertragsStatus.valueOf(statusInput)

        val vertragId = vertragService.create(vertragDTO)
        vertragDTO = vertragService.get(vertragId)
        variablesOut.put("Vertrag", vertragDTO)
        vertragDTO.berechneteJahrespraemie?.let {
            variablesOut["berechneteJahrespraemie"] = it
        }

        logger.info("Variables Out {}", variablesOut)

        client.newCompleteCommand(job.key)
            .variables(variablesOut)
            .send().join()

    }
}

// =========================================================================
// NEUER HANDLER: Aktualisiert den Status eines bestehenden Vertrages
// =========================================================================
class UpdateVertragsstatusJobHandler(val vertragService: VertragService) : JobHandler {
    val logger = LoggerFactory.getLogger(UpdateVertragsstatusJobHandler::class.java)

    @Throws(java.lang.Exception::class)
    override fun handle(client: JobClient, job: ActivatedJob) {
        logger.info("Job handled {}", job.type)
        logger.info("Variables In {}", job.variables)
        var variablesOut = job.variablesAsMap

        var extrahierteId: kotlin.Long? = null

        if (variablesOut.containsKey("vertragIdBackup") && variablesOut.get("vertragIdBackup") != null) {
            val backupStr = variablesOut.get("vertragIdBackup").toString()
            if (backupStr.matches(Regex("\\d+"))) {
                extrahierteId = backupStr.toLongOrNull()
            }
        }

        else if (variablesOut.containsKey("Vertrag")) {
            val vertragMap = variablesOut.get("Vertrag") as? Map<*, *>
            if (vertragMap != null && vertragMap.containsKey("id")) {
                val idStr = vertragMap.get("id").toString()
                if (idStr.matches(Regex("\\d+"))) {
                    extrahierteId = idStr.toLongOrNull()
                }
            }
        }

        val finaleId = extrahierteId
        if (finaleId != null) {

            val bestehenderVertrag = vertragService.get(finaleId)


            val neuerStatusString = variablesOut.getOrDefault("vertragsstatus", "AKTIVIERT").toString()
            bestehenderVertrag.status = VertragsStatus.valueOf(neuerStatusString)
            variablesOut["hausratDetailsId"]?.let {
                bestehenderVertrag.hausratDetailsId = parseHausratDetailsId(it)
            }
            variablesOut["privathaftpflichtDetailsId"]?.let {
                bestehenderVertrag.privathaftpflichtDetailsId = parsePrivathaftpflichtDetailsId(it)
            }
            val praemieRaw = variablesOut["berechneteJahrespraemie"]
                ?: variablesOut["hausratJahrespraemieEuro"]
                ?: variablesOut["berechnetePraemie"]
                ?: variablesOut["phvJahrespraemieEuro"]
            if (praemieRaw != null) {
                bestehenderVertrag.berechneteJahrespraemie = parsePraemie(praemieRaw)
            }

            vertragService.update(finaleId, bestehenderVertrag)

            variablesOut.put("Vertrag", bestehenderVertrag)
            bestehenderVertrag.berechneteJahrespraemie?.let {
                variablesOut["berechneteJahrespraemie"] = it
            }
            logger.info("Vertrag ID {} erfolgreich auf Status {} gesetzt.", finaleId, neuerStatusString)
        } else {
            logger.error("Fehler: Keine Vertrag-ID im Prozess gefunden!")
        }

        client.newCompleteCommand(job.key)
            .variables(variablesOut)
            .send().join()
    }
}

private fun parseHausratDetailsId(value: Any): kotlin.Long =
    value.toString().trim().toLongOrNull()?.takeIf { it > 0 }
        ?: throw IllegalArgumentException("Invalid positive hausratDetailsId: $value")

private fun parsePrivathaftpflichtDetailsId(value: Any): kotlin.Long =
    value.toString().trim().toLongOrNull()?.takeIf { it > 0 }
        ?: throw IllegalArgumentException("Invalid positive privathaftpflichtDetailsId: $value")

private fun parsePraemie(value: Any): BigDecimal? = when (value) {
    is BigDecimal -> value
    is Number -> value.toString().toBigDecimalOrNull()
    is String -> value.trim().replace(",", ".").toBigDecimalOrNull()
    else -> null
}

data class VertragssparteOption(
    val label: String?,
    val value: String?
)

class VertragssparteSource() {
    var entry: MutableList<VertragssparteOption> = mutableListOf()
}