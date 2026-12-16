package de.thkoeln.bpalab.kundendatensystem.versicherung.jobworker

import de.thkoeln.bpalab.kundendatensystem.versicherung.model.VertragDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.VertragsStatus
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.MitarbeiterService
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.VersicherungssparteService
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.Zahlungsweise
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.MailNotificationService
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
                     val mailNotificationService: MailNotificationService,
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
            .handler(UpdateVertragsstatusJobHandler(vertragService, mailNotificationService))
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

        vertragDTO.processInstanceKey = job.processInstanceKey
        vertragDTO.kundennummer = variablesOut.getOrDefault("kundennummer", "").toString()

        val tarifRaw = (variablesOut["tarifID"] ?: variablesOut["tarifId"] ?: variablesOut["tarif"])
            ?.toString()?.trim()
        if (!tarifRaw.isNullOrEmpty()) {
            vertragDTO.tarifID = tarifRaw.toLongOrNull()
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
        if (praemieRaw != null) {
            vertragDTO.berechneteJahrespraemie = when (praemieRaw) {
                is BigDecimal -> praemieRaw
                is Number -> BigDecimal.valueOf(praemieRaw.toDouble())
                is String -> praemieRaw.trim().replace(",", ".").toBigDecimalOrNull()
                else -> null
            }
        }

        val statusInput = variablesOut["vertragsstatus"]?.toString()
        vertragDTO.status = parseVertragsStatus(statusInput, VertragsStatus.IN_PRUEFUNG)

        val schufaDokumentName = variablesOut["schufaDokumentName"]?.toString()?.trim()?.ifBlank { null }
            ?: variablesOut["bonitaetDokumentName"]?.toString()?.trim()?.ifBlank { null }
        val schufaAusstellungsdatum = variablesOut["schufaAusstellungsdatum"]?.toString()?.trim()?.ifBlank { null }
        val schufaNegativmerkmale = variablesOut["schufaNegativmerkmale"]?.toString()?.trim()?.ifBlank { null }
        val schufaKorrekturHinweis = variablesOut["schufaKorrekturHinweis"]?.toString()?.trim()?.ifBlank { null }
        val bonitaetAbweichungHinweis = variablesOut["bonitaetAbweichungHinweis"]?.toString()?.trim()?.ifBlank { null }
        val manuellePruefungErforderlich = isFlagTrue(variablesOut["manuellePruefungErforderlich"])

        if (manuellePruefungErforderlich && vertragDTO.status == VertragsStatus.AKTIVIERT) {
            // Verbindlicher serverseitiger Guard: bei Identitätsabweichung oder Korrekturwunsch niemals auto-aktivieren
            vertragDTO.status = VertragsStatus.IN_PRUEFUNG
            variablesOut["vertragsstatus"] = "IN_PRUEFUNG"
        }

        vertragDTO.schufaDokumentName = schufaDokumentName
        vertragDTO.schufaAusstellungsdatum = schufaAusstellungsdatum
        vertragDTO.schufaNegativmerkmale = schufaNegativmerkmale
        vertragDTO.schufaKorrekturHinweis = schufaKorrekturHinweis
        vertragDTO.bonitaetAbweichungHinweis = bonitaetAbweichungHinweis
        if (schufaDokumentName != null || schufaKorrekturHinweis != null || bonitaetAbweichungHinweis != null) {
            val scoreRaw = variablesOut["bonitaetsScore"]
            vertragDTO.schufaBonitaetsScore = when (scoreRaw) {
                is Number -> scoreRaw.toInt()
                is String -> scoreRaw.trim().toIntOrNull()
                else -> null
            }
        }

        val pruefnotiz = variablesOut["pruefnotiz"]?.toString()?.trim()?.ifBlank { null }
        if (pruefnotiz != null) {
            vertragDTO.pruefnotiz = pruefnotiz
        }
        if (vertragDTO.status == VertragsStatus.ABGELEHNT) {
            vertragDTO.ablehnungsgrund = resolveAblehnungsgrund(variablesOut, null)
        }

        val vertragId = vertragService.create(vertragDTO)
        vertragDTO = vertragService.get(vertragId)
        variablesOut.put("Vertrag", vertragDTO)

        logger.info("Variables Out {}", variablesOut)

        client.newCompleteCommand(job.key)
            .variables(variablesOut)
            .send().join()

    }
}

// =========================================================================
// NEUER HANDLER: Aktualisiert den Status eines bestehenden Vertrages
// =========================================================================
class UpdateVertragsstatusJobHandler(
    val vertragService: VertragService,
    val mailNotificationService: MailNotificationService? = null
) : JobHandler {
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
            val vorherigerStatus = bestehenderVertrag.status

            val neuerStatusString = variablesOut["vertragsstatus"]?.toString()
            val neuerStatus = parseVertragsStatus(neuerStatusString, VertragsStatus.AKTIVIERT)
            bestehenderVertrag.status = neuerStatus

            val pruefnotiz = variablesOut["pruefnotiz"]?.toString()?.trim()?.ifBlank { null }
            if (pruefnotiz != null) {
                bestehenderVertrag.pruefnotiz = pruefnotiz
            }
            if (neuerStatus == VertragsStatus.ABGELEHNT) {
                bestehenderVertrag.ablehnungsgrund = resolveAblehnungsgrund(
                    variablesOut,
                    bestehenderVertrag.ablehnungsgrund
                )
            }

            vertragService.update(finaleId, bestehenderVertrag)
            val aktualisierterVertrag = vertragService.get(finaleId)

            val fallbackEmail = variablesOut["email"]?.toString()?.trim()?.ifBlank { null }
            when (neuerStatus) {
                VertragsStatus.AKTIVIERT -> {
                    if (vorherigerStatus == VertragsStatus.DEAKTIVIERT) {
                        mailNotificationService?.sendVertragReaktiviertMail(aktualisierterVertrag, fallbackEmail)
                    } else {
                        mailNotificationService?.sendVertragAktiviertMail(aktualisierterVertrag, fallbackEmail)
                    }
                }
                VertragsStatus.ABGELEHNT -> {
                    mailNotificationService?.sendVertragAbgelehntMail(
                        aktualisierterVertrag,
                        aktualisierterVertrag.ablehnungsgrund ?: "Ablehnung nach Prüfung der Annahmerichtlinien.",
                        fallbackEmail
                    )
                }
                VertragsStatus.DEAKTIVIERT -> {
                    mailNotificationService?.sendKuendigungBestaetigtMail(
                        aktualisierterVertrag,
                        variablesOut["kuendigungsgrund"]?.toString(),
                        fallbackEmail
                    )
                }
                VertragsStatus.IN_PRUEFUNG -> Unit
            }

            variablesOut.put("Vertrag", aktualisierterVertrag)
            logger.info("Vertrag ID {} erfolgreich auf Status {} gesetzt.", finaleId, neuerStatus)
        } else {
            logger.error("Fehler: Keine Vertrag-ID im Prozess gefunden!")
        }

        client.newCompleteCommand(job.key)
            .variables(variablesOut)
            .send().join()
    }
}

data class VertragssparteOption(
    val label: String?,
    val value: String?
)

class VertragssparteSource() {
    var entry: MutableList<VertragssparteOption> = mutableListOf()
}

private val statusLogger = LoggerFactory.getLogger("VertragsStatusParser")

/**
 * Normalizes DMN/process status strings (including legacy `"AKTIV"`) to [VertragsStatus].
 */
private fun parseVertragsStatus(raw: String?, default: VertragsStatus): VertragsStatus {
    return when (val normalized = raw?.trim()?.uppercase()) {
        null, "" -> default
        "AKTIV", "AKTIVIERT" -> VertragsStatus.AKTIVIERT
        "IN_PRUEFUNG" -> VertragsStatus.IN_PRUEFUNG
        "DEAKTIVIERT" -> VertragsStatus.DEAKTIVIERT
        "ABGELEHNT" -> VertragsStatus.ABGELEHNT
        else -> {
            statusLogger.warn("Unbekannter Vertragsstatus '{}', verwende Fallback {}", normalized, default)
            default
        }
    }
}

private fun isFlagTrue(raw: Any?): Boolean = when (raw) {
    is Boolean -> raw
    is String -> raw.trim().equals("true", ignoreCase = true)
    else -> false
}

private fun resolveAblehnungsgrund(
    variables: Map<String, Any>,
    existingReason: String?
): String {
    val manualReason = variables["ablehnungsgrund"]?.toString()?.trim()?.ifBlank { null }
    if (manualReason != null) {
        return manualReason
    }
    val existing = existingReason?.trim()?.ifBlank { null }
    if (existing != null) {
        return existing
    }

    val alter = when (val raw = variables["alter"]) {
        is Number -> raw.toInt()
        is String -> raw.trim().toIntOrNull()
        else -> null
    }
    if (alter != null && alter < 18) {
        return "Automatische Ablehnung nach Annahmerichtlinien: Mindestalter (18 Jahre) nicht erreicht."
    }

    val score = when (val raw = variables["bonitaetsScore"]) {
        is Number -> raw.toInt()
        is String -> raw.trim().toIntOrNull()
        else -> null
    }
    if (score != null && score < 50) {
        return "Automatische Ablehnung nach Risikoprüfung: Bonitätsscore ($score %) unterhalb des erforderlichen Mindestwerts."
    }

    return "Automatische Ablehnung nach Tarif- und Risikoprüfung gemäß Annahmerichtlinien."
}