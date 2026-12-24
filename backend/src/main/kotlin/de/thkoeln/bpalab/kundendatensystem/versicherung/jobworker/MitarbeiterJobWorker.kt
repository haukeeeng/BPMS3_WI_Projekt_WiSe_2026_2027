package de.thkoeln.bpalab.kundendatensystem.versicherung.jobworker

import de.thkoeln.bpalab.kundendatensystem.versicherung.service.MitarbeiterService
import io.camunda.client.CamundaClient
import io.camunda.client.api.response.ActivatedJob
import io.camunda.client.api.worker.JobClient
import io.camunda.client.api.worker.JobHandler
import org.slf4j.LoggerFactory
import org.springframework.beans.factory.annotation.Value
import org.springframework.stereotype.Component
import java.time.Duration
import java.lang.Long

@Component
class MitarbeiterJobWorker(val camundaClient: CamundaClient,
                     val mitarbeiterService: MitarbeiterService,
                     @Value("\${jobworker.getAllMitarbeiterJobType}") val jobAllMitarbeiterName: String
) {
    val logger = LoggerFactory.getLogger(MitarbeiterJobWorker::class.java)
    init {
        logger.info("client starting...")
        runCatching {
            camundaClient.newTopologyRequest().send().join()
            camundaClient.newWorker()
                .jobType(jobAllMitarbeiterName)
                .handler(AllMitarbeiterJobHandler(mitarbeiterService))
                .timeout(Duration.ofSeconds(10).toMillis())
                .open()
            logger.info("Worker <{}> opened", jobAllMitarbeiterName)
        }.onFailure { err ->
            logger.warn("MitarbeiterJobWorker konnte noch nicht geöffnet werden: {}", err.message)
        }
    }
}

class AllMitarbeiterJobHandler(val mitarbeiterService: MitarbeiterService
                         ) : JobHandler
{
    val logger = LoggerFactory.getLogger(AllMitarbeiterJobHandler::class.java)

    @Throws(java.lang.Exception::class)
    override fun handle(client: JobClient, job: ActivatedJob) {
        logger.info("Job handled {}", job.type)
        logger.info("Variables In {}", job.variables)
        var variablesOut = job.variablesAsMap
        val allMitarbeiter = try {
            mitarbeiterService.findAll()
        } catch (e: Exception) {
            null
        }
        variablesOut.put("MitarbeiterList", allMitarbeiter)

        var source = MitarbeiterSource()
        allMitarbeiter?.map { mitarbeiter ->
            val option = MitarbeiterOption(mitarbeiter.nachname, Long.valueOf(mitarbeiter.id!!).toString())
            source.entry.add(option)
        }
        variablesOut.put("mitarbeiterSource", source.entry)

        logger.info("Variables Out {}", variablesOut)

        client.newCompleteCommand(job.key)
            .variables(variablesOut)
            .send().join()

    }
}

data class MitarbeiterOption(
    val label: String?,
    val value: String?
)

class MitarbeiterSource() {
    var entry: MutableList<MitarbeiterOption> = mutableListOf()
}