package de.thkoeln.bpalab.kundendatensystem.versicherung.jobworker

import de.thkoeln.bpalab.kundendatensystem.versicherung.model.KfzStellplatz
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.KfzTarifvariante
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.KfzVersicherungDetailsDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.FahrzeugRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.KfzVersicherungDetailsService
import de.thkoeln.bpalab.kundendatensystem.versicherung.util.NotFoundException
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.TarifRepository
import io.camunda.client.CamundaClient
import io.camunda.client.api.response.ActivatedJob
import io.camunda.client.api.worker.JobClient
import io.camunda.client.api.worker.JobHandler
import org.slf4j.LoggerFactory
import org.springframework.beans.factory.annotation.Value
import org.springframework.stereotype.Component
import java.math.BigDecimal
import java.time.Duration
import java.time.LocalDate

@Component
class KfzJobWorker(
    private val camundaClient: CamundaClient,
    private val fahrzeugRepository: FahrzeugRepository,
    private val tarifRepository: TarifRepository,
    private val kfzVersicherungDetailsService: KfzVersicherungDetailsService,
    @Value("\${jobworker.getAllFahrzeugeJobType:getAllFahrzeugeBPA-C}")
    private val jobGetAllFahrzeugeName: String,
    @Value("\${jobworker.getAllTarifeJobType:getAllTarifeBPA-C}")
    private val jobGetAllTarifeName: String,
    @Value("\${jobworker.berechneKfzPraemieJobType:berechneKfzPraemieBPA-C}")
    private val jobBerechneKfzPraemieName: String
) {
    private val logger = LoggerFactory.getLogger(KfzJobWorker::class.java)

    init {
        logger.info("Starting KfzJobWorker...")
        runCatching {
            camundaClient.newTopologyRequest().send().join()

            camundaClient.newWorker()
                .jobType(jobGetAllFahrzeugeName)
                .handler(GetAllFahrzeugeJobHandler(fahrzeugRepository))
                .timeout(Duration.ofSeconds(10).toMillis())
                .open()
            logger.info("Worker <{}> opened", jobGetAllFahrzeugeName)

            camundaClient.newWorker()
                .jobType(jobGetAllTarifeName)
                .handler(GetAllTarifeJobHandler(tarifRepository))
                .timeout(Duration.ofSeconds(10).toMillis())
                .open()
            logger.info("Worker <{}> opened", jobGetAllTarifeName)

            camundaClient.newWorker()
                .jobType(jobBerechneKfzPraemieName)
                .handler(BerechneKfzPraemieJobHandler(fahrzeugRepository, kfzVersicherungDetailsService))
                .timeout(Duration.ofSeconds(10).toMillis())
                .open()
            logger.info("Worker <{}> opened", jobBerechneKfzPraemieName)
        }.onFailure { err ->
            logger.warn("KfzJobWorker konnte noch nicht geöffnet werden: {}", err.message)
        }
    }
}

class GetAllFahrzeugeJobHandler(
    private val fahrzeugRepository: FahrzeugRepository
) : JobHandler {
    private val logger = LoggerFactory.getLogger(GetAllFahrzeugeJobHandler::class.java)

    override fun handle(client: JobClient, job: ActivatedJob) {
        logger.info("Job handled {}", job.type)
        val variablesOut = job.variablesAsMap

        val options = fahrzeugRepository.findAll().mapNotNull { fahrzeug ->
            val fin = fahrzeug.fin ?: return@mapNotNull null
            val label = "${fahrzeug.marke ?: ""} ${fahrzeug.modell ?: ""} (${fahrzeug.antriebsart ?: ""}) – ${fahrzeug.basisJahrespreis ?: BigDecimal.ZERO} €".trim()
            FahrzeugOption(label = label, value = fin)
        }

        variablesOut["fahrzeugeSource"] = options
        logger.info("Loaded {} Fahrzeug-Optionen", options.size)

        client.newCompleteCommand(job.key)
            .variables(variablesOut)
            .send()
            .join()
    }
}

class BerechneKfzPraemieJobHandler(
    private val fahrzeugRepository: FahrzeugRepository,
    private val kfzVersicherungDetailsService: KfzVersicherungDetailsService
) : JobHandler {
    private val logger = LoggerFactory.getLogger(BerechneKfzPraemieJobHandler::class.java)

    override fun handle(client: JobClient, job: ActivatedJob) {
        logger.info("Job handled {}", job.type)
        logger.info("Variables In {}", job.variables)
        val variablesOut = job.variablesAsMap

        val fin = variablesOut["fahrzeugFin"]?.toString()?.trim()
            ?: throw IllegalArgumentException("Variable 'fahrzeugFin' fehlt")

        val fahrzeug = fahrzeugRepository.findById(fin)
            .orElseThrow { NotFoundException("Fahrzeug mit FIN $fin nicht gefunden") }

        val basisPreis = fahrzeug.basisJahrespreis ?: BigDecimal.ZERO

        // Zuschlag aus der DMN-Tabelle (z. B. Variable 'zuschlagJahrEuro')
        val zuschlagRaw = variablesOut["zuschlagJahrEuro"]
        val zuschlag: BigDecimal = when (zuschlagRaw) {
            is BigDecimal -> zuschlagRaw
            is Number -> BigDecimal.valueOf(zuschlagRaw.toDouble())
            is String -> zuschlagRaw.trim().replace(",", ".").toBigDecimalOrNull() ?: BigDecimal.ZERO
            else -> BigDecimal.ZERO
        }

        val gesamtPraemie: BigDecimal = basisPreis.add(zuschlag)

        // Optional: KfzVersicherungDetails speichern, falls Angaben übergeben wurden
        val detailsDTO = KfzVersicherungDetailsDTO().apply {
            fahrzeugFin = fin
            tarifvariante = variablesOut["tarifvariante"]?.toString()?.trim()?.uppercase()?.let {
                runCatching { KfzTarifvariante.valueOf(it) }.getOrNull()
            }
            stellplatz = variablesOut["stellplatz"]?.toString()?.trim()?.uppercase()?.let {
                runCatching { KfzStellplatz.valueOf(it) }.getOrNull()
            }
            jahreskilometer = variablesOut["jahreskilometer"]?.toString()?.toIntOrNull()
            juengsterFahrer_Date = variablesOut["juengsterFahrer_Date"]?.toString()?.takeIf { it.isNotBlank() }?.let {
                runCatching { LocalDate.parse(it) }.getOrNull()
            }
            sfKlasseHaftpflicht = variablesOut["sfKlasseHaftpflicht"]?.toString()?.trim()
            sfKlasseVollkasko = variablesOut["sfKlasseVollkasko"]?.toString()?.trim()
            kennzeichen = variablesOut["kennzeichen"]?.toString()?.trim()
            hsn = variablesOut["hsn"]?.toString()?.trim()
            tsn = variablesOut["tsn"]?.toString()?.trim()
        }

        val detailsId = kfzVersicherungDetailsService.create(detailsDTO)

        variablesOut["basisJahrespreis"] = basisPreis
        variablesOut["zuschlagJahrEuro"] = zuschlag
        variablesOut["berechneteJahrespraemie"] = gesamtPraemie
        variablesOut["kfzVersicherungDetailsId"] = detailsId

        logger.info("Berechnet: Basis {} + Zuschlag {} = {} (Details-ID: {})", basisPreis, zuschlag, gesamtPraemie, detailsId)

        client.newCompleteCommand(job.key)
            .variables(variablesOut)
            .send()
            .join()
    }
}

class GetAllTarifeJobHandler(
    private val tarifRepository: TarifRepository
) : JobHandler {
    private val logger = LoggerFactory.getLogger(GetAllTarifeJobHandler::class.java)

    override fun handle(client: JobClient, job: ActivatedJob) {
        logger.info("Job handled {}", job.type)
        val variablesOut = job.variablesAsMap

        val options = tarifRepository.findAll().mapNotNull { tarif ->
            val id = tarif.id ?: return@mapNotNull null
            val label = tarif.tarifName ?: "Tarif $id"
            FahrzeugOption(label = label, value = id.toString())
        }

        variablesOut["tarifeSource"] = options
        logger.info("Loaded {} Tarif-Optionen", options.size)

        client.newCompleteCommand(job.key)
            .variables(variablesOut)
            .send()
            .join()
    }
}

data class FahrzeugOption(
    val label: String?,
    val value: String?
)

