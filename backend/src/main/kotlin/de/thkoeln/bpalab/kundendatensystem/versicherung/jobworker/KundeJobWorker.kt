package de.thkoeln.bpalab.kundendatensystem.versicherung.jobworker

import de.thkoeln.bpalab.kundendatensystem.versicherung.model.KundeDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.KundeService
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.MitarbeiterService
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.VertragService
import de.thkoeln.bpalab.kundendatensystem.versicherung.util.NotFoundException
import io.camunda.client.CamundaClient
import io.camunda.client.api.response.ActivatedJob
import io.camunda.client.api.worker.JobClient
import io.camunda.client.api.worker.JobHandler
import org.slf4j.LoggerFactory
import org.springframework.beans.factory.annotation.Value
import org.springframework.stereotype.Component
import java.lang.Long
import java.time.Duration

@Component
class KundeJobWorker(val camundaClient: CamundaClient,
                     val kundeService: KundeService,
                     val mitarbeiterService: MitarbeiterService,
                     val vertragService: VertragService,
                     @Value("\${jobworker.getKundeJobType}") val jobGetKundeName: String,
                     @Value("\${jobworker.createKundeJobType}") val jobCreateKundeName: String,
                     @Value("\${jobworker.findeKundeJobType}") val jobFindeKundeName: String,
                     @Value("\${jobworker.getAllKundeJobType}") val jobAllKundeName: String,
                     @Value("\${jobworker.updateKundeLoeschvermerkJobType:updateKundeLoeschvermerkBPA-C}") val jobUpdateKundeLoeschvermerkName: String

) {
    val logger = LoggerFactory.getLogger(KundeJobWorker::class.java)
    init {
        logger.info("client starting...")
        // connection test
        camundaClient.newTopologyRequest().send().join();

        camundaClient.newWorker()
            .jobType(jobGetKundeName)
            .handler(KundeJobHandler(kundeService, vertragService))
            .timeout(Duration.ofSeconds(10).toMillis())
            .open()
        logger.info("Worker <{}> opened", jobGetKundeName)

        camundaClient.newWorker()
            .jobType(jobCreateKundeName)
            .handler(CreateKundeJobHandler(kundeService))
            .timeout(Duration.ofSeconds(10).toMillis())
            .open()
        logger.info("Worker <{}> opened", jobCreateKundeName)

        camundaClient.newWorker()
            .jobType(jobAllKundeName)
            .handler(AllKundeJobHandler(kundeService, mitarbeiterService))
            .timeout(Duration.ofSeconds(10).toMillis())
            .open()
        logger.info("Worker <{}> opened", jobAllKundeName)

        camundaClient.newWorker()
            .jobType(jobFindeKundeName)
            .handler(FindKundeJobHandler(kundeService))
            .timeout(Duration.ofSeconds(10).toMillis())
            .open()
        logger.info("Worker <{}> opened", jobFindeKundeName)

        camundaClient.newWorker()
            .jobType(jobUpdateKundeLoeschvermerkName)
            .handler(UpdateKundeLoeschvermerkJobHandler(kundeService))
            .timeout(Duration.ofSeconds(10).toMillis())
            .open()
        logger.info("Worker <{}> opened", jobUpdateKundeLoeschvermerkName)
    }
}

// Handler for jobworker.getKundeJobType
class KundeJobHandler(val kundeService: KundeService,
                      val vertragService: VertragService
) : JobHandler
{
    val logger = LoggerFactory.getLogger(KundeJobHandler::class.java)

    @Throws(java.lang.Exception::class)
    override fun handle(client: JobClient, job: ActivatedJob) {
        logger.info("Job handled {}", job.type)
        logger.info("Variables In {}", job.variables)
        var variablesOut = job.variablesAsMap // copy variables
        val kundenummer = variablesOut.getOrDefault("kundennummer", "")
                .toString()
        val kundeDTO = try {
            kundeService.get(kundenummer)
        } catch (e: NotFoundException) {
            client.newThrowErrorCommand(job).errorCode("kundeNotFound").send().join()
            return
        }

        variablesOut.put("Kunde", kundeDTO)
        logger.info("Variables Out {}", variablesOut)

        client.newCompleteCommand(job.key)
            .variables(variablesOut)
            .send().join()
    }
}

// Handler for jobworker.createKundeJobType
class CreateKundeJobHandler(val kundeService: KundeService
) : JobHandler
{
    val logger = LoggerFactory.getLogger(CreateKundeJobHandler::class.java)

    @Throws(java.lang.Exception::class)
    override fun handle(client: JobClient, job: ActivatedJob) {
        logger.info("Job handled {}", job.type)
        logger.info("Variables In {}", job.variables)
        var variablesOut = job.variablesAsMap // copy variables
        var kundeDTO = KundeDTO(null)



        if (variablesOut.containsKey("kundennummerBackup") && variablesOut.get("kundennummerBackup") != null) {
            kundeDTO.kundennummer = variablesOut.get("kundennummerBackup").toString()
        } else if (variablesOut.containsKey("Kunde")) {
            val bestehenderKunde = variablesOut.get("Kunde") as? Map<*, *>
            if (bestehenderKunde != null && bestehenderKunde.containsKey("kundennummer")) {
                kundeDTO.kundennummer = bestehenderKunde.get("kundennummer").toString()
            }
        } else if (variablesOut.containsKey("kundennummer")) {
            kundeDTO.kundennummer = variablesOut.get("kundennummer").toString()
        }

        val loeschvermerkInput = variablesOut.getOrDefault("loeschvermerk", false)
        if (loeschvermerkInput is Boolean) {
            kundeDTO.loeschvermerk = loeschvermerkInput
        } else {
            kundeDTO.loeschvermerk = java.lang.Boolean.parseBoolean(loeschvermerkInput.toString())
        }


        // Kundenstammdaten
        kundeDTO.vorname = variablesOut.getOrDefault("vorname", "").toString()
        kundeDTO.nachname = variablesOut.getOrDefault("nachname", "").toString()
        kundeDTO.geburtsdatum = variablesOut.getOrDefault("geburtsdatum", "").toString()
        kundeDTO.email = variablesOut.getOrDefault("email", "").toString()
        kundeDTO.vertriebsmitarbeiter = Long.valueOf(variablesOut.get("mitarbeiter").toString())

        // Anschrift Informationen
        kundeDTO.strasse = variablesOut.getOrDefault("strasse", "").toString()
        kundeDTO.hausnummer = variablesOut.getOrDefault("hausnummer", "").toString()
        kundeDTO.plz = variablesOut.getOrDefault("plz", "").toString()
        kundeDTO.ort = variablesOut.getOrDefault("ort", "").toString()
        kundeDTO.anschrift = variablesOut.getOrDefault("anschrift", "").toString()

        //
        kundeDTO.berufsgruppe = variablesOut.getOrDefault("berufsgruppe", "").toString()
        kundeDTO.iban = variablesOut.getOrDefault("iban", "").toString()

        val boniRaw = variablesOut["bonitaetsScore"]?.toString()?.trim()
        kundeDTO.bonitaetsScore = if (!boniRaw.isNullOrEmpty()) boniRaw.toIntOrNull() else null



        val kundennumer = kundeService.create(kundeDTO)
        kundeDTO = kundeService.get(kundennumer)
        variablesOut.put("Kunde", kundeDTO)
        logger.info("Variables Out {}", variablesOut)

        client.newCompleteCommand(job.key)
            .variables(variablesOut)
            .send().join()
    }
}

// Handler for jobworker.getAllKundeJobType
class AllKundeJobHandler(val kundeService: KundeService,
                         val mitarbeiterService: MitarbeiterService
                         ) : JobHandler
{
    val logger = LoggerFactory.getLogger(AllKundeJobHandler::class.java)

    @Throws(java.lang.Exception::class)
    override fun handle(client: JobClient, job: ActivatedJob) {
        logger.info("Job handled {}", job.type)
        logger.info("Variables In {}", job.variables)
        var variablesOut = job.variablesAsMap
        val allKunden = try {
            kundeService.findAll()
        } catch (e: Exception) {
            null
        }
        variablesOut.put("KundeList", allKunden)

        logger.info("Variables Out {}", variablesOut)

        client.newCompleteCommand(job.key)
            .variables(variablesOut)
            .send().join()
    }
}

// Handler for jobworker.editKundeJobType
class FindKundeJobHandler(val kundeService: KundeService
) : JobHandler
{
    val logger = LoggerFactory.getLogger(FindKundeJobHandler::class.java)

    @Throws(java.lang.Exception::class)
    override fun handle(client: JobClient, job: ActivatedJob) {
        logger.info("Job handled {}", job.type)
        logger.info("Variables In {}", job.variables)
        var variablesOut = job.variablesAsMap // copy variables
        val vorname = variablesOut.getOrDefault("vorname", "").toString()
        val nachname = variablesOut.getOrDefault("nachname", "").toString()
        val geburtsdatum = variablesOut.getOrDefault("geburtsdatum", "").toString()
        val kundeDTO = kundeService.getKundeByNachnameVornameGeburtsdatum(nachname, vorname, geburtsdatum)
        if (kundeDTO != null) {
            variablesOut.put("Kunde", kundeDTO)
            logger.info("Variables Out {}", variablesOut)

            client.newCompleteCommand(job.key)
                .variables(variablesOut)
                .send().join()
        } else {
            client.newThrowErrorCommand(job).errorCode("kundeNotFound").send().join()
        }

    }
}

// =========================================================================
// NEUER HANDLER: Aktualisiert NUR den Löschvermerk eines bestehenden Kunden
// =========================================================================
class UpdateKundeLoeschvermerkJobHandler(val kundeService: KundeService) : JobHandler {
    val logger = LoggerFactory.getLogger(UpdateKundeLoeschvermerkJobHandler::class.java)

    @Throws(java.lang.Exception::class)
    override fun handle(client: JobClient, job: ActivatedJob) {
        logger.info("Job handled {}", job.type)
        logger.info("Variables In {}", job.variables)
        var variablesOut = job.variablesAsMap

        var kundenNr: String? = null

        if (variablesOut.containsKey("kundennummerBackup") && variablesOut.get("kundennummerBackup") != null) {
            kundenNr = variablesOut.get("kundennummerBackup").toString()
        } else if (variablesOut.containsKey("Kunde")) {
            val kundeMap = variablesOut.get("Kunde") as? Map<*, *>
            if (kundeMap != null && kundeMap.containsKey("kundennummer")) {
                kundenNr = kundeMap.get("kundennummer").toString()
            }
        } else if (variablesOut.containsKey("kundennummer")) {
            kundenNr = variablesOut.get("kundennummer").toString()
        }

        if (kundenNr != null && kundenNr.isNotBlank()) {

            var bestehenderKunde = kundeService.get(kundenNr)

            val loeschvermerkInput = variablesOut.getOrDefault("loeschvermerk", false)
            val neuerLoeschvermerk = if (loeschvermerkInput is Boolean) {
                loeschvermerkInput
            } else {
                java.lang.Boolean.parseBoolean(loeschvermerkInput.toString())
            }

            bestehenderKunde.loeschvermerk = neuerLoeschvermerk


            try {
                kundeService.update(kundenNr,bestehenderKunde)
            } catch (e: Exception) {
                logger.error("Fehler beim Speichern des Kunden: {}", e.message)
            }

            variablesOut.put("Kunde", bestehenderKunde)
            logger.info("Kunde {} Löschvermerk erfolgreich auf {} gesetzt.", kundenNr, neuerLoeschvermerk)
        } else {
            logger.error("Fehler: Keine Kundennummer im Prozess gefunden. Löschvermerk konnte nicht gesetzt werden!")
        }

        client.newCompleteCommand(job.key)
            .variables(variablesOut)
            .send().join()
    }
}
