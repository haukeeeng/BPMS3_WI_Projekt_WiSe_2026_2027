package de.thkoeln.bpalab.kundendatensystem.versicherung.service

import io.camunda.client.CamundaClient
import org.slf4j.LoggerFactory
import org.springframework.beans.factory.annotation.Value
import org.springframework.boot.ApplicationArguments
import org.springframework.boot.ApplicationRunner
import org.springframework.stereotype.Service
import java.io.File
import java.security.MessageDigest
import java.util.concurrent.ConcurrentHashMap

data class CamundaDeploySummary(
    val camundaConnected: Boolean,
    val deployedCount: Int,
    val skippedCount: Int,
    val failedCount: Int,
    val files: List<String>,
    val errors: List<String>
)

@Service
class CamundaAutoDeployService(
    private val camundaClient: CamundaClient,
    @Value("\${secure4you.camunda.auto-deploy:true}")
    private val autoDeployEnabled: Boolean
) : ApplicationRunner {

    private val logger = LoggerFactory.getLogger(CamundaAutoDeployService::class.java)
    private val deployedHashes = ConcurrentHashMap<String, String>()

    override fun run(args: ApplicationArguments) {
        if (!autoDeployEnabled) {
            logger.info("Camunda Auto-Deploy ist deaktiviert (secure4you.camunda.auto-deploy=false).")
            return
        }
        val summary = deployAll(force = false)
        if (!summary.camundaConnected) {
            logger.warn("Camunda 8 ist beim Start noch nicht erreichbar – Auto-Deploy übersprungen (manueller Trigger: POST /api/antrag/camunda/deploy).")
        } else if (summary.deployedCount > 0) {
            logger.info("Camunda Auto-Deploy abgeschlossen: {} Datei(en) deployed, {} übersprungen, {} fehlgeschlagen.", summary.deployedCount, summary.skippedCount, summary.failedCount)
        }
    }

    fun deployAll(force: Boolean = false): CamundaDeploySummary {
        val camundaRoot = findCamundaRoot()
        if (camundaRoot == null) {
            logger.warn("Camunda-Verzeichnis wurde relativ zum Arbeitsverzeichnis nicht gefunden.")
            return CamundaDeploySummary(
                camundaConnected = false,
                deployedCount = 0,
                skippedCount = 0,
                failedCount = DEPLOY_FILES.size,
                files = emptyList(),
                errors = listOf("Camunda-Verzeichnis nicht gefunden")
            )
        }

        val connected = runCatching {
            camundaClient.newTopologyRequest().send().join()
            true
        }.getOrDefault(false)

        if (!connected) {
            return CamundaDeploySummary(
                camundaConnected = false,
                deployedCount = 0,
                skippedCount = 0,
                failedCount = 0,
                files = emptyList(),
                errors = listOf("Camunda 8 ist derzeit nicht erreichbar.")
            )
        }

        val deployed = mutableListOf<String>()
        val errors = mutableListOf<String>()
        var skipped = 0

        for (relPath in DEPLOY_FILES) {
            val file = File(camundaRoot, relPath)
            if (!file.exists() || !file.isFile) {
                errors.add("Datei fehlt: $relPath")
                logger.warn("Camunda Auto-Deploy: Datei fehlt '{}'", relPath)
                continue
            }

            val hash = sha256(file.readBytes())
            if (!force && deployedHashes[relPath] == hash) {
                skipped++
                continue
            }

            val result = runCatching {
                camundaClient.newDeployResourceCommand()
                    .addResourceFile(file.absolutePath)
                    .send()
                    .join()
            }

            if (result.isSuccess) {
                deployedHashes[relPath] = hash
                deployed.add(relPath)
            } else {
                val msg = result.exceptionOrNull()?.message ?: "Unbekannter Deployment-Fehler"
                errors.add("$relPath: $msg")
                logger.warn("Camunda Auto-Deploy fehlgeschlagen für '{}': {}", relPath, msg)
            }
        }

        return CamundaDeploySummary(
            camundaConnected = true,
            deployedCount = deployed.size,
            skippedCount = skipped,
            failedCount = errors.size,
            files = deployed,
            errors = errors
        )
    }

    private fun findCamundaRoot(): File? {
        val candidates = listOf(File("../Camunda"), File("Camunda"))
        return candidates.firstOrNull { it.exists() && it.isDirectory }
    }

    private fun sha256(bytes: ByteArray): String =
        MessageDigest.getInstance("SHA-256")
            .digest(bytes)
            .joinToString("") { "%02x".format(it) }

    companion object {
        val DEPLOY_FILES: List<String> = listOf(
            // 11 DMN-Tabellen (gehärteter HEAD-Stand)
            "DMN/zahnzusatz_zuschlag.dmn",
            "DMN/pflegezusatz_zuschlag.dmn",
            "DMN/hausrat_praemie.dmn",
            "DMN/kfz-praemien-zuschlaege.dmn",
            "DMN/privathaftpflicht_praemie.dmn",
            "DMN/vertragsentscheidung.dmn",
            "DMN/vertragsentscheidung_zahnzusatz.dmn",
            "DMN/vertragsentscheidung_pflegezusatz.dmn",
            "DMN/vertragsentscheidung_hausrat.dmn",
            "DMN/vertragsentscheidung_kfz.dmn",
            "DMN/vertragsentscheidung_privathaftpflicht.dmn",
            // 4 Camunda-8.10-Formulare
            "Formulare/01_NeuesForm1.0_prototyp.form",
            "Formulare/06_Widerruf_prototyp.form",
            "Formulare/07_Genehmigung_prüfen.form",
            "Formulare/08_Support_Anfrage.form",
            // 4 produktive BPMN-Prozesse
            "BPMN/BPMS_3_final_prototyp_edit.bpmn",
            "BPMN/BPA-C-Online-Gesundheit.bpmn",
            "BPMN/BPA-C-Rueckgewinnung.bpmn",
            "BPMN/BPA-C-Support.bpmn"
        )
    }
}
