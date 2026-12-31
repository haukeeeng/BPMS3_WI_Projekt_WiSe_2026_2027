package de.thkoeln.bpalab.kundendatensystem.versicherung.jobworker

import de.thkoeln.bpalab.kundendatensystem.versicherung.model.VertragDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.VertragsStatus
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.MitarbeiterService
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.VersicherungssparteService
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.Zahlungsweise
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.FahrzeugRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.TarifRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.MailNotificationService
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.VertragService
import de.thkoeln.bpalab.kundendatensystem.versicherung.util.NotFoundException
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
import java.math.RoundingMode

@Component
class VertragJobWorker(
    val camundaClient: CamundaClient,
    val vertragService: VertragService,
    val versicherungssparteService: VersicherungssparteService,
    val tarifRepository: TarifRepository,
    val fahrzeugRepository: FahrzeugRepository,
    val mailNotificationService: MailNotificationService,
    @Value("\${jobworker.createVertragJobType}") val jobCreateVertragName: String,
    @Value("\${jobworker.getAllVersicherungssparteJobType}") val jobAllVersicherungsssparteName: String,
    @Value("\${jobworker.updateVertragsstatusJobType}") val jobUpdateVertragsstatusName: String,
    @Value("\${jobworker.notifyKundeJobType:notifyKundeBPA-C}") val jobNotifyKundeName: String
) {
    val logger = LoggerFactory.getLogger(MitarbeiterJobWorker::class.java)
    init {
        logger.info("client starting...")
        runCatching {
            camundaClient.newTopologyRequest().send().join()

            camundaClient.newWorker()
                .jobType(jobCreateVertragName)
                .handler(CreateVertragJobHandler(vertragService, tarifRepository, fahrzeugRepository))
                .timeout(Duration.ofSeconds(10).toMillis())
                .open()
            logger.info("Worker <{}> opened", jobCreateVertragName)

            camundaClient.newWorker()
                .jobType(jobAllVersicherungsssparteName)
                .handler(AllVersicherungssparteJobHandler(versicherungssparteService))
                .timeout(Duration.ofSeconds(10).toMillis())
                .open()
            logger.info("Worker <{}> opened", jobAllVersicherungsssparteName)

            camundaClient.newWorker()
                .jobType(jobUpdateVertragsstatusName)
                .handler(UpdateVertragsstatusJobHandler(vertragService, tarifRepository, mailNotificationService, fahrzeugRepository))
                .timeout(Duration.ofSeconds(10).toMillis())
                .open()
            logger.info("Worker <{}> opened", jobUpdateVertragsstatusName)

            camundaClient.newWorker()
                .jobType(jobNotifyKundeName)
                .handler(NotifyKundeJobHandler(mailNotificationService))
                .timeout(Duration.ofSeconds(10).toMillis())
                .open()
            logger.info("Worker <{}> opened", jobNotifyKundeName)
        }.onFailure { err ->
            logger.warn("VertragJobWorker konnte noch nicht geöffnet werden: {}", err.message)
        }
    }
}

class NotifyKundeJobHandler(
    private val mailNotificationService: MailNotificationService
) : JobHandler {
    private val logger = LoggerFactory.getLogger(NotifyKundeJobHandler::class.java)

    override fun handle(client: JobClient, job: ActivatedJob) {
        val variables = job.variablesAsMap
        val vertrag = variables["Vertrag"] as? Map<*, *>
        val status = (variables["vertragsstatus"] ?: vertrag?.get("status"))
            ?.toString()
            ?.trim()
            ?.uppercase()
        val manualReview = isFlagTrue(variables["manuellePruefungErforderlich"])
        if (manualReview || status == null || status == VertragsStatus.IN_PRUEFUNG.name) {
            val name = listOfNotNull(
                variables["vorname"]?.toString()?.trim()?.ifBlank { null },
                variables["nachname"]?.toString()?.trim()?.ifBlank { null }
            ).joinToString(" ").ifBlank { "Kundin oder Kunde" }
            val email = variables["email"]?.toString()?.trim()?.ifBlank { null }
                ?: vertrag?.get("kundeEmail")?.toString()?.trim()?.ifBlank { null }
            val vertragId = variables["vertragIdBackup"]?.toString()
                ?: vertrag?.get("id")?.toString()
            mailNotificationService.sendPruefungEingangMail(name, email, vertragId)
        }

        logger.info("Job handled {} (Eingangs-/Prüfbenachrichtigung verarbeitet)", job.type)
        client.newCompleteCommand(job.key)
            .variables(mapOf("kundeBenachrichtigt" to true))
            .send()
            .join()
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


class CreateVertragJobHandler(
    val vertragService: VertragService,
    private val tarifRepository: TarifRepository,
    private val fahrzeugRepository: FahrzeugRepository? = null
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
        vertragDTO.sparteKey = variablesOut["sparteKey"]?.toString()?.trim()?.ifBlank { null }
            ?: variablesOut["sparte"]?.toString()?.trim()?.ifBlank { null }
        variablesOut["pflegezusatzDetailsId"]?.let {
            vertragDTO.pflegezusatzDetailsId = parsePositiveDetailsId(it, "pflegezusatzDetailsId")
        }
        variablesOut["zahnzusatzDetailsId"]?.let {
            vertragDTO.zahnzusatzDetailsId = parsePositiveDetailsId(it, "zahnzusatzDetailsId")
        }
        variablesOut["hausratDetailsId"]?.let {
            vertragDTO.hausratDetailsId = parsePositiveDetailsId(it, "hausratDetailsId")
        }
        variablesOut["privathaftpflichtDetailsId"]?.let {
            vertragDTO.privathaftpflichtDetailsId = parsePositiveDetailsId(it, "privathaftpflichtDetailsId")
        }
        variablesOut["kfzVersicherungDetailsId"]?.let {
            vertragDTO.kfzVersicherungDetailsId = parsePositiveDetailsId(it, "kfzVersicherungDetailsId")
        }
        variablesOut["gesundheitsdatenId"]?.let {
            vertragDTO.gesundheitsdatenId = parsePositiveDetailsId(it, "gesundheitsdatenId")
        }
        vertragDTO.versicherungsbeginn = variablesOut["versicherungsbeginn"]?.toString()?.trim()?.ifBlank { null }
        vertragDTO.selbstbeteiligung = parseOptionalBigDecimal(variablesOut["selbstbeteiligung"], "selbstbeteiligung")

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

        val premiumVars = variablesOut.toMutableMap<String, Any?>()
        vertragDTO.berechneteJahrespraemie = resolveAnnualPremium(
            premiumVars,
            tarifRepository,
            vertragDTO.tarifID,
            fahrzeugRepository
        )
        vertragDTO.basisJahrespraemie = (premiumVars["basisJahrespraemie"] as? BigDecimal)
        vertragDTO.dmnZuschlagJahrEuro = (premiumVars["dmnZuschlagJahrEuro"] as? BigDecimal)
        premiumVars.forEach { (key, value) ->
            if (value != null && key in PREMIUM_SYNC_KEYS) {
                variablesOut[key] = value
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

        if (manuellePruefungErforderlich) {
            // Verbindlicher serverseitiger Guard: ein als prüfpflichtig markierter Antrag bleibt in manueller Prüfung.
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
        variablesOut["vertragIdBackup"] = vertragId.toString()
        vertragDTO.basisJahrespraemie?.let {
            variablesOut["basisJahrespraemie"] = it
        }
        vertragDTO.dmnZuschlagJahrEuro?.let {
            variablesOut["dmnZuschlagJahrEuro"] = it
        }
        vertragDTO.berechneteJahrespraemie?.let {
            variablesOut["berechneteJahrespraemie"] = it
            variablesOut["berechneteMonatspraemie"] = it.divide(BigDecimal("12"), 2, RoundingMode.HALF_UP)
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
class UpdateVertragsstatusJobHandler(
    val vertragService: VertragService,
    private val tarifRepository: TarifRepository? = null,
    val mailNotificationService: MailNotificationService? = null,
    private val fahrzeugRepository: FahrzeugRepository? = null
) : JobHandler {
    val logger = LoggerFactory.getLogger(UpdateVertragsstatusJobHandler::class.java)

    @Throws(java.lang.Exception::class)
    override fun handle(client: JobClient, job: ActivatedJob) {
        logger.info("Job handled {}", job.type)
        logger.info("Variables In {}", job.variables)
        var variablesOut = job.variablesAsMap

        var extrahierteId: kotlin.Long? = null

        val backupRaw = variablesOut["vertragIdBackup"]?.toString()?.trim()
        val directIdRaw = variablesOut["vertragId"]?.toString()?.trim()
        if (!backupRaw.isNullOrEmpty() && backupRaw.matches(Regex("\\d+"))) {
            extrahierteId = backupRaw.toLongOrNull()
        } else if (!directIdRaw.isNullOrEmpty() && directIdRaw.matches(Regex("\\d+"))) {
            extrahierteId = directIdRaw.toLongOrNull()
        } else if (variablesOut.containsKey("Vertrag")) {
            val vertragMap = variablesOut.get("Vertrag") as? Map<*, *>
            if (vertragMap != null && vertragMap.containsKey("id")) {
                val idStr = vertragMap.get("id").toString()
                if (idStr.matches(Regex("\\d+"))) {
                    extrahierteId = idStr.toLongOrNull()
                }
            }
        }
        if (extrahierteId == null) {
            extrahierteId = vertragService.findByProcessInstanceKey(job.processInstanceKey)?.id
        }

        val finaleId = extrahierteId
        if (finaleId != null) {

            val bestehenderVertrag = vertragService.get(finaleId)
            val vorherigerStatus = bestehenderVertrag.status

            val neuerStatusString = (variablesOut["zielVertragsstatus"] ?: variablesOut["vertragsstatus"])?.toString()
            val neuerStatus = parseVertragsStatus(neuerStatusString, VertragsStatus.AKTIVIERT)
            bestehenderVertrag.status = neuerStatus
            variablesOut["pflegezusatzDetailsId"]?.let {
                bestehenderVertrag.pflegezusatzDetailsId = parsePositiveDetailsId(it, "pflegezusatzDetailsId")
            }
            variablesOut["zahnzusatzDetailsId"]?.let {
                bestehenderVertrag.zahnzusatzDetailsId = parsePositiveDetailsId(it, "zahnzusatzDetailsId")
            }
            variablesOut["hausratDetailsId"]?.let {
                bestehenderVertrag.hausratDetailsId = parsePositiveDetailsId(it, "hausratDetailsId")
            }
            variablesOut["privathaftpflichtDetailsId"]?.let {
                bestehenderVertrag.privathaftpflichtDetailsId = parsePositiveDetailsId(it, "privathaftpflichtDetailsId")
            }
            variablesOut["kfzVersicherungDetailsId"]?.let {
                bestehenderVertrag.kfzVersicherungDetailsId = parsePositiveDetailsId(it, "kfzVersicherungDetailsId")
            }
            if (tarifRepository != null) {
                val premiumVars = variablesOut.toMutableMap<String, Any?>()
                val resolvedPremium = resolveAnnualPremium(
                    premiumVars,
                    tarifRepository,
                    bestehenderVertrag.tarifID,
                    fahrzeugRepository
                )
                if (resolvedPremium != null) {
                    bestehenderVertrag.berechneteJahrespraemie = resolvedPremium
                }
                (premiumVars["basisJahrespraemie"] as? BigDecimal)?.let {
                    bestehenderVertrag.basisJahrespraemie = it
                }
                (premiumVars["dmnZuschlagJahrEuro"] as? BigDecimal)?.let {
                    bestehenderVertrag.dmnZuschlagJahrEuro = it
                }
                premiumVars.forEach { (key, value) ->
                    if (value != null && key in PREMIUM_SYNC_KEYS) {
                        variablesOut[key] = value
                    }
                }
            }

            val pruefnotiz = variablesOut["pruefnotiz"]?.toString()?.trim()?.ifBlank { null }
            if (pruefnotiz != null) {
                bestehenderVertrag.pruefnotiz = pruefnotiz
            }
            val kuendigungsgrund = variablesOut["kuendigungsgrund"]?.toString()?.trim()?.ifBlank { null }
            if (kuendigungsgrund != null) {
                bestehenderVertrag.kuendigungsgrund = kuendigungsgrund
            }
            if (neuerStatus == VertragsStatus.AKTIVIERT && vorherigerStatus != VertragsStatus.AKTIVIERT) {
                bestehenderVertrag.aktiviertAmEpochMs = System.currentTimeMillis()
            }
            if (neuerStatus == VertragsStatus.ABGELEHNT) {
                bestehenderVertrag.ablehnungsgrund = resolveAblehnungsgrund(
                    variablesOut,
                    bestehenderVertrag.ablehnungsgrund
                )
            }

            vertragService.update(finaleId, bestehenderVertrag)
            val aktualisierterVertrag = vertragService.get(finaleId)

            if (vorherigerStatus != neuerStatus) {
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
                            kuendigungsgrund ?: aktualisierterVertrag.kuendigungsgrund,
                            fallbackEmail
                        )
                    }
                    VertragsStatus.IN_PRUEFUNG -> Unit
                }
            }

            variablesOut.put("Vertrag", aktualisierterVertrag)
            variablesOut["vertragsstatus"] = neuerStatus.name
            variablesOut["hatWeitereAktiveVertraege"] =
                vertragService.hasOtherActiveContracts(aktualisierterVertrag.kundennummer, finaleId)
            aktualisierterVertrag.berechneteJahrespraemie?.let {
                variablesOut["berechneteJahrespraemie"] = it
            }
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

private val PREMIUM_SYNC_KEYS = setOf(
    "basisJahrespraemie",
    "dmnZuschlagJahrEuro",
    "pflegeZuschlagJahrEuro",
    "zahnZuschlagJahrEuro",
    "berechneteJahrespraemie"
)

private fun parsePositiveDetailsId(value: Any, name: String): kotlin.Long =
    value.toString().trim().toLongOrNull()?.takeIf { it > 0 }
        ?: throw IllegalArgumentException("Invalid positive $name: $value")

private fun parseOptionalBigDecimal(value: Any?, name: String): BigDecimal? {
    val raw = value?.toString()?.trim()?.ifBlank { null } ?: return null
    return raw.toBigDecimalOrNull()
        ?: throw IllegalArgumentException("Invalid $name: $raw")
}

internal fun resolveAnnualPremium(
    variables: MutableMap<String, Any?>,
    tarifRepository: TarifRepository,
    fallbackTarifId: kotlin.Long? = null,
    fahrzeugRepository: FahrzeugRepository? = null
): BigDecimal? {
    val surchargeKeys = listOf("pflegeZuschlagJahrEuro", "zahnZuschlagJahrEuro")
    val suppliedSurchargeKeys = surchargeKeys.filter { variables[it] != null }
    if (suppliedSurchargeKeys.isNotEmpty()) {
        val surcharge = suppliedSurchargeKeys
            .map { key -> parseNonNegativePremium(variables.getValue(key)!!, key) }
            .fold(BigDecimal.ZERO, BigDecimal::add)
        val baseRaw = variables["basisJahrespraemie"]
        val base = if (baseRaw != null) {
            parseNonNegativePremium(baseRaw, "basisJahrespraemie")
        } else {
            val tariffIdRaw = variables["tarifID"] ?: variables["tarifId"] ?: variables["tarif"]
            val tariffIdText = tariffIdRaw?.toString()?.trim()?.takeIf { it.isNotEmpty() }
            val tariffId = if (tariffIdText != null) {
                tariffIdText.toLongOrNull()
                    ?: throw IllegalArgumentException("Invalid tarifID '$tariffIdText': expected a 64-bit integer")
            } else {
                fallbackTarifId ?: throw IllegalArgumentException(
                    "Variable 'tarifID' or 'basisJahrespraemie' is required with a Pflege- or Zahnzusatz surcharge"
                )
            }
            val tarif = tarifRepository.findById(tariffId)
                .orElseThrow { NotFoundException("tarif not found") }
            val explicitAnnual = tarif.basisJahrespraemie
            if (explicitAnnual != null && explicitAnnual.signum() > 0) {
                parseNonNegativePremium(explicitAnnual, "basisJahrespraemie")
            } else {
                val monthlyBase = tarif.grundpraemieMonatlich
                    ?: throw IllegalArgumentException(
                        "Tarif $tariffId has no grundpraemieMonatlich for supplemental premium calculation"
                    )
                parseNonNegativePremium(monthlyBase, "grundpraemieMonatlich")
                    .multiply(BigDecimal("12"))
            }
        }
        val total = base.add(surcharge)
        variables["basisJahrespraemie"] = base
        variables["dmnZuschlagJahrEuro"] = surcharge
        suppliedSurchargeKeys.forEach { key ->
            variables[key] = parseNonNegativePremium(variables.getValue(key)!!, key)
        }
        variables["berechneteJahrespraemie"] = total
        return total
    }

    val kfzSurchargeRaw = variables["zuschlagJahrEuro"]
    if (kfzSurchargeRaw != null) {
        val kfzSurcharge = parseSignedAmount(kfzSurchargeRaw, "zuschlagJahrEuro")
        val baseRaw = variables["basisJahrespraemie"] ?: variables["basisJahrespreis"]
        val fin = (variables["fin"] ?: variables["fahrzeugFin"])?.toString()?.trim()?.ifBlank { null }
        val base = when {
            baseRaw != null -> parseNonNegativePremium(baseRaw, "basisJahrespraemie")
            fin != null && fahrzeugRepository != null ->
                fahrzeugRepository.findById(fin).orElse(null)?.basisJahrespreis ?: BigDecimal("420.00")
            else -> BigDecimal("420.00")
        }
        val total = base.add(kfzSurcharge).max(BigDecimal("24.00")).setScale(2, RoundingMode.HALF_UP)
        variables["basisJahrespraemie"] = base
        variables["dmnZuschlagJahrEuro"] = kfzSurcharge
        variables["berechneteJahrespraemie"] = total
        return total
    }

    val directDmnKey = listOf("hausratJahrespraemieEuro", "phvJahrespraemieEuro")
        .firstOrNull { variables[it] != null }
    if (directDmnKey != null && variables["berechneteJahrespraemie"] == null) {
        val directAmount = parseNonNegativePremium(variables.getValue(directDmnKey)!!, directDmnKey)
            .max(BigDecimal("24.00")).setScale(2, RoundingMode.HALF_UP)
        variables["basisJahrespraemie"] = BigDecimal.ZERO
        variables["dmnZuschlagJahrEuro"] = directAmount
        variables["berechneteJahrespraemie"] = directAmount
        return directAmount
    }

    val premiumKeysInPriorityOrder = listOf(
        "berechneteJahrespraemie",
        "hausratJahrespraemieEuro",
        "berechnetePraemie",
        "phvJahrespraemieEuro"
    )
    val selectedKey = premiumKeysInPriorityOrder.firstOrNull { variables[it] != null } ?: return null
    return parseNonNegativePremium(variables.getValue(selectedKey)!!, selectedKey)
}

private fun parseSignedAmount(value: Any, name: String): BigDecimal {
    return when (value) {
        is BigDecimal -> value
        is Number -> value.toString().toBigDecimalOrNull()
        is String -> value.trim().replace(",", ".").toBigDecimalOrNull()
        else -> null
    } ?: throw IllegalArgumentException("Invalid amount for '$name': $value")
}

private fun parseNonNegativePremium(value: Any, name: String): BigDecimal {
    val amount = when (value) {
        is BigDecimal -> value
        is Number -> value.toString().toBigDecimalOrNull()
        is String -> value.trim().replace(",", ".").toBigDecimalOrNull()
        else -> null
    } ?: throw IllegalArgumentException("Invalid amount for '$name': $value")
    require(amount.signum() >= 0) { "Amount for '$name' must not be negative: $value" }
    return amount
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
    if (score != null && score < 40) {
        return "Automatische Ablehnung nach Risikoprüfung: Bonitätsscore ($score %) liegt unter der Annahmegrenze."
    }
    if (score != null && score < 50) {
        return "Automatische Ablehnung nach Risikoprüfung: Bonitätsscore ($score %) unterhalb des erforderlichen Mindestwerts."
    }

    val fehlendeZaehne = (variables["fehlendeZaehneAnzahl"] as? Number)?.toInt()
        ?: variables["fehlendeZaehneAnzahl"]?.toString()?.toIntOrNull()
    if (fehlendeZaehne != null && fehlendeZaehne > 4) {
        return "Automatische Ablehnung nach Annahmerichtlinien (Zahnzusatz): Mehr als 4 fehlende Zähne ($fehlendeZaehne)."
    }

    val pflegegrad = variables["pflegegradStatus"]?.toString()?.trim()?.uppercase()
    if (pflegegrad != null && pflegegrad != "KEINER" && pflegegrad.isNotBlank()) {
        return "Automatische Ablehnung nach Annahmerichtlinien (Pflegezusatz): Bestehender oder beantragter Pflegegrad ($pflegegrad)."
    }

    val vorschaeden = (variables["vorschaedenAnzahl"] ?: variables["vorschadenAnzahl"])?.toString()?.toIntOrNull()
    if (vorschaeden != null && vorschaeden >= 4) {
        return "Automatische Ablehnung nach Annahmerichtlinien: Mindestens 4 Vorschäden ($vorschaeden) in den letzten 5 Jahren."
    }

    val vorerkr = variables["vorerkrankungen"]
    if (vorerkr is Collection<*> && vorerkr.any { it?.toString()?.equals("krebs", ignoreCase = true) == true }) {
        return "Automatische Ablehnung nach Annahmerichtlinien: Angegebene schwere Vorerkrankung (Krebserkrankung)."
    }

    return "Automatische Ablehnung nach Tarif- und Risikoprüfung gemäß Annahmerichtlinien."
}