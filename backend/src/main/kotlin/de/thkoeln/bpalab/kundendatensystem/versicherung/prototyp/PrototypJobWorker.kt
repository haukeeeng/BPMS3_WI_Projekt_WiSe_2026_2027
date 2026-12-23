package de.thkoeln.bpalab.kundendatensystem.versicherung.prototyp

import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Kunde
import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Vertrag
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.VertragsStatus
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.Zahlungsweise
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.KundeRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.MitarbeiterRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.VertragRepository
import io.camunda.client.CamundaClient
import io.camunda.client.api.response.ActivatedJob
import io.camunda.client.api.worker.JobClient
import org.slf4j.LoggerFactory
import org.springframework.stereotype.Component
import java.math.BigDecimal
import java.math.RoundingMode
import java.time.Duration
import java.time.Instant

@Component
class PrototypJobWorker(
    private val camundaClient: CamundaClient,
    private val kundeRepo: KundeRepository,
    private val mitarbeiterRepo: MitarbeiterRepository,
    private val vertragRepo: VertragRepository,
    private val tarifKatalogRepo: PrototypTarifKatalogRepository,
    private val fahrzeugRepo: PrototypFahrzeugRepository,
    private val detailsRepo: PrototypVertragDetailsRepository,
    private val mailService: PrototypMailService
) {
    private val logger = LoggerFactory.getLogger(PrototypJobWorker::class.java)

    init {
        openWorker("findeKundePrototypBPA-C", ::handleFindeKunde)
        openWorker("createKundePrototypBPA-C", ::handleCreateKunde)
        openWorker("createVertragPrototypBPA-C", ::handleCreateVertrag)
        openWorker("updateVertragsstatusPrototypBPA-C", ::handleUpdateVertragsstatus)
        openWorker("updateKundeLoeschvermerkPrototypBPA-C", ::handleUpdateLoeschvermerk)
        openWorker("notifyKundePrototypBPA-C", ::handleNotifyKunde)
    }

    private fun openWorker(jobType: String, fn: (JobClient, ActivatedJob) -> Unit) {
        runCatching {
            camundaClient.newWorker()
                .jobType(jobType)
                .handler { client, job -> fn(client, job) }
                .timeout(Duration.ofSeconds(15).toMillis())
                .open()
            logger.info("Prototyp-Worker <{}> geöffnet", jobType)
        }.onFailure { err ->
            logger.warn("Prototyp-Worker <{}> konnte noch nicht geöffnet werden: {}", jobType, err.message)
        }
    }

    private fun handleFindeKunde(client: JobClient, job: ActivatedJob) {
        val vars = job.variablesAsMap
        val kdnr = vars["kundennummer"]?.toString()?.trim().orEmpty()
        val vorname = vars["vorname"]?.toString()?.trim().orEmpty()
        val nachname = vars["nachname"]?.toString()?.trim().orEmpty()
        val geburtsdatum = vars["geburtsdatum"]?.toString()?.trim().orEmpty()

        val found: Kunde? = when {
            kdnr.isNotBlank() -> kundeRepo.findById(kdnr).orElse(null)
            vorname.isNotBlank() && nachname.isNotBlank() && geburtsdatum.isNotBlank() ->
                kundeRepo.findByNachnameAndVornameAndGeburtsdatum(nachname, vorname, geburtsdatum)
            else -> null
        }

        if (found == null) {
            logger.info("Kunde ({} {}, KdNr={}) nicht gefunden -> werfe BPMN-Error kundeNotFound", vorname, nachname, kdnr)
            client.newThrowErrorCommand(job.key)
                .errorCode("kundeNotFound")
                .errorMessage("Kunde nicht im Bestand gefunden")
                .send()
                .join()
            return
        }

        // Optionale Kontaktdaten aktualisieren
        vars["email"]?.toString()?.trim()?.takeIf { it.isNotBlank() }?.let { found.email = it }
        vars["iban"]?.toString()?.trim()?.takeIf { it.isNotBlank() }?.let { found.iban = it }
        vars["berufsgruppe"]?.toString()?.trim()?.takeIf { it.isNotBlank() }?.let { found.berufsgruppe = it }
        vars["bonitaetsScore"]?.toString()?.toIntOrNull()?.let { found.bonitaetsScore = it }
        kundeRepo.save(found)

        detailsRepo.findByProcessInstanceKey(job.processInstanceKey)?.let { det ->
            det.kundennummer = found.kundennummer
            det.neukunde = false
            det.aktuellerBpmnSchritt = "BESTANDSKUNDE_GEFUNDEN"
            det.updatedAt = Instant.now().toString()
            detailsRepo.save(det)
        }

        val out = HashMap<String, Any>(vars)
        out["kundennummer"] = found.kundennummer ?: ""
        out["neukunde"] = false
        out["email"] = found.email ?: ""
        out["anschrift"] = found.anschrift ?: ""
        client.newCompleteCommand(job.key).variables(out).send().join()
    }

    private fun handleCreateKunde(client: JobClient, job: ActivatedJob) {
        val vars = job.variablesAsMap
        val maId = vars["mitarbeiter"]?.toString()?.toLongOrNull()
        val mitarbeiter = (if (maId != null) mitarbeiterRepo.findById(maId).orElse(null) else null)
            ?: mitarbeiterRepo.findAll().firstOrNull()
            ?: throw IllegalStateException("Kein Vertriebsmitarbeiter in DB vorhanden")

        val nextNum = (kundeRepo.findAll().mapNotNull { it.kundennummer?.filter(Char::isDigit)?.toLongOrNull() }.maxOrNull() ?: 0L) + 1L
        val kdnr = nextNum.toString().padStart(8, '0')

        val strasse = vars["strasse"]?.toString()?.trim().orEmpty()
        val hausnummer = vars["hausnummer"]?.toString()?.trim().orEmpty()
        val plz = vars["plz"]?.toString()?.trim().orEmpty()
        val ort = vars["ort"]?.toString()?.trim().orEmpty()
        val anschrift = listOf(listOf(strasse, hausnummer).filter { it.isNotBlank() }.joinToString(" "), listOf(plz, ort).filter { it.isNotBlank() }.joinToString(" "))
            .filter { it.isNotBlank() }
            .joinToString(", ")

        val neuerKunde = kundeRepo.save(Kunde().apply {
            this.kundennummer = kdnr
            this.vorname = vars["vorname"]?.toString()?.trim() ?: "Unbekannt"
            this.nachname = vars["nachname"]?.toString()?.trim() ?: "Unbekannt"
            this.geburtsdatum = vars["geburtsdatum"]?.toString()?.trim() ?: "1990-01-01"
            this.email = vars["email"]?.toString()?.trim()
            this.strasse = strasse
            this.hausnummer = hausnummer
            this.plz = plz
            this.ort = ort
            this.anschrift = anschrift
            this.berufsgruppe = vars["berufsgruppe"]?.toString()?.trim()
            this.iban = vars["iban"]?.toString()?.trim()
            this.bonitaetsScore = vars["bonitaetsScore"]?.toString()?.toIntOrNull() ?: 80
            this.loeschvermerk = false
            this.vertriebsmitarbeiter = mitarbeiter
        })

        detailsRepo.findByProcessInstanceKey(job.processInstanceKey)?.let { det ->
            det.kundennummer = neuerKunde.kundennummer
            det.neukunde = true
            det.aktuellerBpmnSchritt = "NEUKUNDE_ANGELEGT"
            det.updatedAt = Instant.now().toString()
            detailsRepo.save(det)
        }

        val out = HashMap<String, Any>(vars)
        out["kundennummer"] = neuerKunde.kundennummer ?: kdnr
        out["neukunde"] = true
        client.newCompleteCommand(job.key).variables(out).send().join()
    }

    private fun handleCreateVertrag(client: JobClient, job: ActivatedJob) {
        val vars = job.variablesAsMap
        val kdnr = vars["kundennummer"]?.toString()?.trim().orEmpty()
        val kunde = kundeRepo.findById(kdnr).orElseThrow { IllegalStateException("Kunde $kdnr nicht gefunden") }

        val sparteRaw = vars["sparte"]?.toString()?.trim() ?: "zahnzusatz"
        val tarifKatalogId = vars["tarifKatalogId"]?.toString()?.toLongOrNull()
        val katalog = (if (tarifKatalogId != null) tarifKatalogRepo.findById(tarifKatalogId).orElse(null) else null)
            ?: tarifKatalogRepo.findAllBySparteKeyIgnoreCaseOrderByBasisJahrespraemieAsc(sparteRaw).firstOrNull()

        val dmnAmount = parseBigDecimal(
            vars["zahnZuschlagJahrEuro"]
                ?: vars["pflegeZuschlagJahrEuro"]
                ?: vars["hausratJahrespraemieEuro"]
                ?: vars["zuschlagJahrEuro"]
                ?: vars["phvJahrespraemieEuro"]
        )

        val basisJahr = when (sparteRaw.lowercase()) {
            "kfz" -> {
                val fin = vars["fin"]?.toString()?.trim().orEmpty()
                val fzg = if (fin.isNotBlank()) fahrzeugRepo.findById(fin).orElse(null) else null
                fzg?.basisJahrespreis ?: parseBigDecimal(vars["basisJahrespreis"]).takeIf { it > BigDecimal.ZERO } ?: BigDecimal("420.00")
            }
            "hausrat", "privathaftpflicht" -> BigDecimal.ZERO
            else -> katalog?.basisJahrespraemie ?: BigDecimal("240.00")
        }

        val jahrespraemie = (basisJahr + dmnAmount).max(BigDecimal("24.00")).setScale(2, RoundingMode.HALF_UP)
        val monatspraemie = jahrespraemie.divide(BigDecimal("12"), 2, RoundingMode.HALF_UP)

        val zwRaw = vars["zahlungsweise"]?.toString()?.trim()?.uppercase() ?: "MONATLICH"
        val zw = runCatching { Zahlungsweise.valueOf(zwRaw) }.getOrDefault(Zahlungsweise.MONATLICH)

        val savedVertrag = vertragRepo.save(Vertrag().apply {
            this.kundennummer = kunde
            this.zahlungsweise = zw
            this.status = VertragsStatus.IN_PRUEFUNG
        })

        val det = detailsRepo.findByProcessInstanceKey(job.processInstanceKey) ?: PrototypVertragDetails().apply {
            processInstanceKey = job.processInstanceKey
            createdAt = Instant.now().toString()
        }
        det.vertragId = savedVertrag.id
        det.kundennummer = kunde.kundennummer
        det.sparte = sparteRaw
        det.sparteLabel = katalog?.sparteLabel ?: sparteRaw
        det.tarifKatalogId = katalog?.id
        det.tarifName = katalog?.tarifName ?: vars["tarifName"]?.toString() ?: sparteRaw
        det.tarifvariante = vars["tarifvariante"]?.toString() ?: katalog?.tarifvariante ?: "komfort"
        det.zahlungsweise = zw.name
        det.basisJahrespraemie = basisJahr
        det.dmnZuschlagJahrEuro = dmnAmount
        det.berechneteJahrespraemie = jahrespraemie
        det.berechneteMonatspraemie = monatspraemie
        det.deckungssumme = katalog?.deckungssumme ?: BigDecimal("10000.00")
        det.vertragsstatus = VertragsStatus.IN_PRUEFUNG.name
        det.aktuellerBpmnSchritt = "DMN1_BERECHNET_VERTRAG_ANGELEGT"
        det.updatedAt = Instant.now().toString()
        detailsRepo.save(det)

        val out = HashMap<String, Any>(vars)
        out["vertragIdBackup"] = savedVertrag.id!!
        out["basisJahrespraemie"] = basisJahr.toDouble()
        out["dmnZuschlagJahrEuro"] = dmnAmount.toDouble()
        out["berechneteJahrespraemie"] = jahrespraemie.toDouble()
        out["berechneteMonatspraemie"] = monatspraemie.toDouble()
        client.newCompleteCommand(job.key).variables(out).send().join()
    }

    private fun handleUpdateVertragsstatus(client: JobClient, job: ActivatedJob) {
        val vars = job.variablesAsMap
        val zielRaw = (vars["zielVertragsstatus"] ?: vars["vertragsstatus"])?.toString()?.trim()?.uppercase() ?: "AKTIVIERT"
        val neuerStatus = when (zielRaw) {
            "AKTIV", "AKTIVIERT" -> VertragsStatus.AKTIVIERT
            "ABGELEHNT" -> VertragsStatus.ABGELEHNT
            "DEAKTIVIERT" -> VertragsStatus.DEAKTIVIERT
            else -> VertragsStatus.IN_PRUEFUNG
        }

        val det = detailsRepo.findByProcessInstanceKey(job.processInstanceKey)
            ?: (vars["vertragIdBackup"]?.toString()?.toLongOrNull()?.let { detailsRepo.findByVertragId(it) })
            ?: (vars["vertragId"]?.toString()?.toLongOrNull()?.let { detailsRepo.findByVertragId(it) })

        val vertragId = det?.vertragId
            ?: vars["vertragIdBackup"]?.toString()?.toLongOrNull()
            ?: vars["vertragId"]?.toString()?.toLongOrNull()

        var kdnr = det?.kundennummer ?: vars["kundennummer"]?.toString()

        if (vertragId != null) {
            vertragRepo.findById(vertragId).ifPresent { v ->
                v.status = neuerStatus
                kdnr = v.kundennummer?.kundennummer ?: kdnr
                vertragRepo.save(v)
            }
        }

        if (det != null) {
            val prevStatus = det.vertragsstatus
            det.vertragsstatus = neuerStatus.name
            vars["pruefnotiz"]?.toString()?.trim()?.takeIf { it.isNotBlank() }?.let { det.pruefnotiz = it }
            vars["kuendigungsgrund"]?.toString()?.trim()?.takeIf { it.isNotBlank() }?.let { det.kuendigungsgrund = it }
            if (neuerStatus == VertragsStatus.ABGELEHNT) {
                det.ablehnungsgrund = vars["ablehnungsgrund"]?.toString()?.trim()?.takeIf { it.isNotBlank() }
                    ?: det.ablehnungsgrund
                    ?: deriveAutoRejectionReason(vars, det)
            }
            if (neuerStatus == VertragsStatus.AKTIVIERT) {
                det.activatedAtEpochMs = System.currentTimeMillis()
                det.aktuellerBpmnSchritt = "WIDERRUFSFENSTER_30S_AKTIV"
            } else {
                det.aktuellerBpmnSchritt = "STATUS_${neuerStatus.name}"
            }
            det.updatedAt = Instant.now().toString()
            detailsRepo.save(det)

            if (prevStatus != neuerStatus.name) {
                sendLifecycleMail(det, neuerStatus)
            }
        }

        val hatWeitereAktive = if (!kdnr.isNullOrBlank()) {
            vertragRepo.findAll().any { v ->
                v.kundennummer?.kundennummer == kdnr &&
                    v.id != vertragId &&
                    v.status == VertragsStatus.AKTIVIERT
            }
        } else false

        val out = HashMap<String, Any>()
        out["vertragsstatus"] = neuerStatus.name
        out["hatWeitereAktiveVertraege"] = hatWeitereAktive
        client.newCompleteCommand(job.key).variables(out).send().join()
    }

    private fun handleUpdateLoeschvermerk(client: JobClient, job: ActivatedJob) {
        val vars = job.variablesAsMap
        val flag = when (val raw = vars["loeschvermerk"]) {
            is Boolean -> raw
            is String -> raw.equals("true", ignoreCase = true)
            else -> false
        }
        val det = detailsRepo.findByProcessInstanceKey(job.processInstanceKey)
        val kdnr = det?.kundennummer ?: vars["kundennummer"]?.toString()
        if (!kdnr.isNullOrBlank()) {
            kundeRepo.findById(kdnr).ifPresent { k ->
                k.loeschvermerk = flag
                kundeRepo.save(k)
            }
        }
        if (det != null) {
            det.aktuellerBpmnSchritt = if (flag) "LOESCHVERMERK_GESETZT" else "VERTRAG_FINAL_AKTIVIERT"
            det.updatedAt = Instant.now().toString()
            detailsRepo.save(det)
        }
        client.newCompleteCommand(job.key).variables(mapOf("loeschvermerkGesetzt" to flag)).send().join()
    }

    private fun handleNotifyKunde(client: JobClient, job: ActivatedJob) {
        detailsRepo.findByProcessInstanceKey(job.processInstanceKey)?.let { det ->
            det.aktuellerBpmnSchritt = "KUNDE_BENACHRICHTIGT"
            det.updatedAt = Instant.now().toString()
            detailsRepo.save(det)
        }
        client.newCompleteCommand(job.key).send().join()
    }

    private fun deriveAutoRejectionReason(vars: Map<String, Any>, det: PrototypVertragDetails): String {
        val alter = det.alterJahre ?: calculateAgeYears(det.geburtsdatum)
        if (alter != null && alter < 18) return "Automatische Ablehnung (DMN 2): Antragsteller ist minderjährig ($alter Jahre < 18)."
        val score = det.bonitaetsScore ?: vars["bonitaetsScore"]?.toString()?.toIntOrNull()
        if (score != null && score < 40) return "Automatische Ablehnung (DMN 2): Bonitätsscore ($score / 100) liegt unter der Annahmegrenze von 40."
        return "Automatische Ablehnung gemäß spartenspezifischer DMN-2-Annahmerichtlinie (${det.sparteLabel ?: det.sparte})."
    }

    private fun sendLifecycleMail(det: PrototypVertragDetails, status: VertragsStatus) {
        val fullName = "${det.vorname.orEmpty()} ${det.nachname.orEmpty()}".trim()
        val vNr = "S4Y-${det.vertragId ?: det.id}"
        when (status) {
            VertragsStatus.AKTIVIERT -> mailService.sendMail(
                vertragId = det.vertragId,
                processInstanceKey = det.processInstanceKey,
                empfaengerEmail = det.email,
                empfaengerName = fullName,
                betreff = "Ihre Versicherungspolice $vNr wurde aktiviert (${det.sparteLabel})",
                kategorie = "AKTIVIERUNG_POLICE",
                inhaltText = "Guten Tag $fullName,\n\nIhr Vertrag $vNr (${det.tarifName}) wurde erfolgreich aktiviert.\nBerechnete Jahresprämie: ${det.berechneteJahrespraemie} € (${det.berechneteMonatspraemie} € / Monat).\nIhre PDF-Police steht ab sofort im Digitalen Postfach zum Download bereit.\nHinweis: Ihr 30-Sekunden-Widerrufsfenster (Demo für 14 Tage) läuft ab jetzt.\n\nFreundliche Grüße\nIhre Secure4You Versicherung",
                hatPdfAnhang = true
            )
            VertragsStatus.ABGELEHNT -> mailService.sendMail(
                vertragId = det.vertragId,
                processInstanceKey = det.processInstanceKey,
                empfaengerEmail = det.email,
                empfaengerName = fullName,
                betreff = "Entscheidung zu Ihrem Versicherungsantrag $vNr",
                kategorie = "ABLEHNUNG",
                inhaltText = "Guten Tag $fullName,\n\nleider können wir Ihren Antrag $vNr (${det.sparteLabel}) nicht annehmen.\nBegründung: ${det.ablehnungsgrund ?: "Annahmerichtlinien nicht erfüllt"}\n\nFreundliche Grüße\nIhre Secure4You Risikoprüfung"
            )
            VertragsStatus.DEAKTIVIERT -> mailService.sendMail(
                vertragId = det.vertragId,
                processInstanceKey = det.processInstanceKey,
                empfaengerEmail = det.email,
                empfaengerName = fullName,
                betreff = "Bestätigung Ihrer Stornierung / Kündigung für Vertrag $vNr",
                kategorie = "WIDERRUF_KUENDIGUNG",
                inhaltText = "Guten Tag $fullName,\n\nhiermit bestätigen wir die Deaktivierung Ihres Vertrags $vNr (${det.tarifName}).\nGrund: ${det.kuendigungsgrund ?: "Widerruf im Widerrufsfenster / Kundenkündigung"}\n\nFreundliche Grüße\nIhre Secure4You Kundenbetreuung"
            )
            else -> {}
        }
    }

    private fun parseBigDecimal(raw: Any?): BigDecimal = when (raw) {
        null -> BigDecimal.ZERO
        is BigDecimal -> raw
        is Number -> BigDecimal.valueOf(raw.toDouble())
        is String -> raw.trim().replace(",", ".").toBigDecimalOrNull() ?: BigDecimal.ZERO
        else -> BigDecimal.ZERO
    }
}
