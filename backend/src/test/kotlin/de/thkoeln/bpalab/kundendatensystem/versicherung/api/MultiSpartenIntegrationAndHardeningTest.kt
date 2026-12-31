package de.thkoeln.bpalab.kundendatensystem.versicherung.api

import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Fahrzeug
import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Kunde
import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Tarif
import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Versicherungssparte
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.GesundheitsdatenDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.domain.Vertrag
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.KfzAntriebsart
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.HausratDetailsDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.KfzVersicherungDetailsDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.PflegezusatzDetailsDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.PrivathaftpflichtDetailsDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.VertragDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.VertragsStatus
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.Zahlungsweise
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.ZahnzusatzDetailsDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.FahrzeugRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.TarifRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.VersicherungssparteRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.repos.VertragRepository
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.CamundaAutoDeployService
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.HausratDetailsService
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.KfzVersicherungDetailsService
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.MailNotificationService
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.GesundheitsdatenService
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.PflegezusatzDetailsService
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.PrivathaftpflichtDetailsService
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.SchufaPdfParserService
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.VertragService
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.ZahnzusatzDetailsService
import io.camunda.client.CamundaClient
import io.camunda.client.api.CamundaFuture
import io.camunda.client.api.command.CreateProcessInstanceCommandStep1
import io.camunda.client.api.command.TopologyRequestStep1
import io.camunda.client.api.response.ProcessInstanceEvent
import io.camunda.client.api.response.Topology
import org.apache.pdfbox.Loader
import org.apache.pdfbox.text.PDFTextStripper
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertNotNull
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import org.mockito.ArgumentCaptor
import org.mockito.ArgumentMatchers.any
import org.mockito.Mockito.inOrder
import org.mockito.Mockito.mock
import org.mockito.Mockito.`when`
import org.springframework.data.domain.Sort
import org.springframework.http.HttpStatus
import org.springframework.http.MediaType
import org.springframework.mail.javamail.JavaMailSender
import org.springframework.mock.web.MockMultipartFile
import org.apache.pdfbox.pdmodel.PDDocument
import org.apache.pdfbox.pdmodel.PDPage
import tools.jackson.databind.json.JsonMapper
import java.io.ByteArrayOutputStream
import java.math.BigDecimal
import java.nio.charset.StandardCharsets
import java.nio.file.Files
import java.nio.file.Path
import java.time.LocalDate
import java.util.Optional
import javax.xml.parsers.DocumentBuilderFactory

class MultiSpartenIntegrationAndHardeningTest {

    private val repoRoot: Path = Path.of("").toAbsolutePath().let { cwd ->
        if (cwd.fileName?.toString() == "backend") cwd.parent else cwd
    }

    @Test
    fun `alle 19 Auto-Deploy-Dateien existieren, sind valide und enthalten die geforderten Haertungen`() {
        val camundaDir = repoRoot.resolve("Camunda")
        assertEquals(19, CamundaAutoDeployService.DEPLOY_FILES.size)

        val dbf = DocumentBuilderFactory.newInstance().apply { isNamespaceAware = true }
        val jsonMapper = JsonMapper.builder().build()

        for (rel in CamundaAutoDeployService.DEPLOY_FILES) {
            val file = camundaDir.resolve(rel)
            assertTrue(Files.exists(file), "Auto-Deploy-Datei fehlt: $rel")
            val content = Files.readString(file, StandardCharsets.UTF_8)
            if (rel.endsWith(".form")) {
                val node = jsonMapper.readTree(content)
                assertEquals(19, node.get("schemaVersion").asInt(), "schemaVersion != 19 in $rel")
            } else {
                dbf.newDocumentBuilder().parse(file.toFile())
            }
        }

        // Zahnzusatz Kumulationsregel + manuellePruefungErforderlich
        val zahnDmn = Files.readString(camundaDir.resolve("DMN/vertragsentscheidung_zahnzusatz.dmn"), StandardCharsets.UTF_8)
        assertTrue(zahnDmn.contains("DecisionRule_ve_zz_kumulation_zuschlag"))
        assertTrue(zahnDmn.contains("DecisionRule_ve_zz_kumulation_zahnersatz"))
        assertTrue(zahnDmn.contains("manuellePruefungErforderlich"))
        assertTrue(zahnDmn.contains("&gt;= 220") || zahnDmn.contains(">= 220"))

        // KFZ ISO-Datums-Guard + bestehende Regeln
        val kfzDmn = Files.readString(camundaDir.resolve("DMN/kfz-praemien-zuschlaege.dmn"), StandardCharsets.UTF_8)
        assertTrue(kfzDmn.contains("matches("), "ISO regex date guard fehlt in kfz-praemien-zuschlaege.dmn")
        assertTrue(kfzDmn.contains("KFZ_TEILKASKO"))
        assertTrue(kfzDmn.contains("CARPORT_STELLPLATZ"))

        // Alle 5 Multi-Sparten-Entscheidungstabellen prüfen
        val multiDmns = listOf(
            "DMN/vertragsentscheidung_zahnzusatz.dmn",
            "DMN/vertragsentscheidung_pflegezusatz.dmn",
            "DMN/vertragsentscheidung_hausrat.dmn",
            "DMN/vertragsentscheidung_kfz.dmn",
            "DMN/vertragsentscheidung_privathaftpflicht.dmn"
        )
        for (rel in multiDmns) {
            val xml = Files.readString(camundaDir.resolve(rel), StandardCharsets.UTF_8)
            assertTrue(xml.contains("manuellePruefungErforderlich"), "manuellePruefungErforderlich fehlt in $rel")
        }

        // BPMS_3_final_prototyp_edit.bpmn: keine Schatten-JobTypes, Assignee gesetzt, Form_zhqo3sy verdrahtet
        val mainBpmn = Files.readString(camundaDir.resolve("BPMN/BPMS_3_final_prototyp_edit.bpmn"), StandardCharsets.UTF_8)
        assertFalse(mainBpmn.contains("PrototypBPA-C"), "Veraltete *PrototypBPA-C JobTypes gefunden")
        assertTrue(mainBpmn.contains("Form_zhqo3sy"))
        assertTrue(mainBpmn.contains("Form_prototyp_widerruf"))
        assertTrue(mainBpmn.contains("""assignee="demo""""))

        // Defektes Duplikat phv_praemie.dmn darf nicht mehr existieren
        assertFalse(Files.exists(camundaDir.resolve("DMN/phv_praemie.dmn")))
    }

    @Test
    fun `Pflege BMI DMN includes 34 comma 95 in the 30 to below 35 band`() {
        val dmn = Files.readString(repoRoot.resolve("Camunda/DMN/pflegezusatz_zuschlag.dmn"))
        val document = DocumentBuilderFactory.newInstance().apply {
            isNamespaceAware = true
        }.newDocumentBuilder().parse(dmn.byteInputStream())
        val rules = document.getElementsByTagNameNS("*", "rule")
        val rule = (0 until rules.length)
            .map { rules.item(it) as org.w3c.dom.Element }
            .single { it.attributes.getNamedItem("id").nodeValue == "DecisionRule_pz_06" }
        val inputEntries = rule.getElementsByTagNameNS("*", "inputEntry")
        val outputEntries = rule.getElementsByTagNameNS("*", "outputEntry")
        val range = inputEntries.item(1).textContent.trim()
        val (minimum, maximum) = range.removeSurrounding("[", ")")
            .split("..")
            .map(String::toDouble)

        assertTrue(34.95 >= minimum && 34.95 < maximum)
        assertEquals("45", outputEntries.item(0).textContent.trim())
    }

    @Test
    fun `KFZ Vollkasko DMN sums the SF class surcharge tiers only for Vollkasko`() {
        val dmn = Files.readString(repoRoot.resolve("Camunda/DMN/kfz-praemien-zuschlaege.dmn"))
        assertTrue(dmn.contains("""hitPolicy="COLLECT" aggregation="SUM""""))
        assertTrue(dmn.contains("""matches(string(sfKlasseVollkasko), "^SF[0-9]+$")"""))

        val expectedTiers = mapOf(
            "DecisionRule_sf_vollkasko_01" to ("[0..3]" to "25"),
            "DecisionRule_sf_vollkasko_02" to ("[4..10]" to "0"),
            "DecisionRule_sf_vollkasko_03" to ("[11..20]" to "-10"),
            "DecisionRule_sf_vollkasko_04" to ("> 20" to "-20")
        )
        val document = DocumentBuilderFactory.newInstance().apply {
            isNamespaceAware = true
        }.newDocumentBuilder().parse(dmn.byteInputStream())
        val rules = document.getElementsByTagNameNS("*", "rule")

        for ((ruleId, expected) in expectedTiers) {
            val rule = (0 until rules.length)
                .map { rules.item(it) as org.w3c.dom.Element }
                .single { it.attributes.getNamedItem("id").nodeValue == ruleId }
            val inputEntries = rule.getElementsByTagNameNS("*", "inputEntry")
            val outputEntries = rule.getElementsByTagNameNS("*", "outputEntry")

            assertEquals("\"KFZ_VOLLKASKO\"", inputEntries.item(0).textContent.trim())
            assertEquals(expected.first, inputEntries.item(5).textContent.trim())
            assertEquals(expected.second, outputEntries.item(0).textContent.trim())
        }
    }

    @Test
    fun `Antrag API rejects more than 32 missing teeth before starting a process`() {
        val sparteRepo = mock(VersicherungssparteRepository::class.java)
        val camundaClient = mock(CamundaClient::class.java)
        val request = AntragRequest().apply {
            vorname = "Mara"
            nachname = "Lindqvist"
            geburtsdatum = "1991-04-12"
            sparte = "zahnzusatz"
            fehlendeZaehneAnzahl = 33
        }

        val response = createController(
            camundaClient = camundaClient,
            sparteRepo = sparteRepo
        ).starteAntrag(request)

        assertEquals(HttpStatus.BAD_REQUEST, response.statusCode)
        assertTrue((response.body as AntragErrorResponse).error.contains("32"))
        org.mockito.Mockito.verifyNoInteractions(sparteRepo, camundaClient)
    }

    @Test
    fun `stammdaten liefern nur oeffentliche Katalogdaten ohne fremde Kundendaten oder IBANs`() {
        val sparteGesundheit = Versicherungssparte().apply { id = 1L; name = "Gesundheit" }
        val tarifZahn = Tarif().apply {
            id = 11L
            tarifName = "Zahnzusatz Direkt"
            tarifvariante = "Direkt"
            grundpraemieMonatlich = BigDecimal("15.00")
            basisJahrespraemie = BigDecimal("180.00")
            deckungssumme = BigDecimal("5000.00")
            versicherungssparte = sparteGesundheit
        }
        val fahrzeug = Fahrzeug().apply {
            fin = "WVWZZZE1ZMP000001"
            hsn = "0603"
            tsn = "CKP"
            marke = "VW"
            modell = "ID.4"
            antriebsart = KfzAntriebsart.ELEKTRO
            leistungKw = 150
            fahrzeugwert = BigDecimal("42000.00")
            erstzulassung = LocalDate.of(2023, 5, 10)
            basisJahrespreis = BigDecimal("480.00")
        }

        val sparteRepo = mock(VersicherungssparteRepository::class.java)
        val tarifRepo = mock(TarifRepository::class.java)
        val fahrzeugRepo = mock(FahrzeugRepository::class.java)
        val camundaClient = mock(CamundaClient::class.java)
        val topoStep = mock(TopologyRequestStep1::class.java)
        @Suppress("UNCHECKED_CAST")
        val topoFuture = mock(CamundaFuture::class.java) as CamundaFuture<Topology>

        `when`(camundaClient.newTopologyRequest()).thenReturn(topoStep)
        `when`(topoStep.send()).thenReturn(topoFuture)
        `when`(topoFuture.join()).thenReturn(mock(Topology::class.java))
        `when`(sparteRepo.findAll(any(Sort::class.java))).thenReturn(listOf(sparteGesundheit))
        `when`(tarifRepo.findAll(any(Sort::class.java))).thenReturn(listOf(tarifZahn))
        `when`(fahrzeugRepo.findAll(any(Sort::class.java))).thenReturn(listOf(fahrzeug))

        val controller = createController(
            camundaClient = camundaClient,
            sparteRepo = sparteRepo,
            tarifRepo = tarifRepo,
            fahrzeugRepo = fahrzeugRepo
        )

        val response = controller.getPublicStammdaten()
        assertEquals(HttpStatus.OK, response.statusCode)
        val body = response.body!!
        assertTrue(body.camundaConnected)
        assertEquals("BPMS_3_final_prototyp_edit", body.processId)
        assertEquals(1, body.sparten.size)
        assertEquals(1, body.tarife.size)
        assertEquals(1, body.fahrzeuge.size)

        val json = JsonMapper.builder().build().writeValueAsString(body).lowercase()
        assertFalse(json.contains("iban"))
        assertFalse(json.contains("geburtsdatum"))
        assertFalse(json.contains("bonitaetsscore"))
        assertFalse(json.contains("vorerkrankung"))
        assertFalse(json.contains("anschrift"))
    }

    @Test
    fun `police pdf endpoint liefert gueltige PDFBox-Police mit Euro-Zeichen, Gedankenstrich und Umlauten`() {
        val dto = VertragDTO().apply {
            id = 42L
            status = VertragsStatus.AKTIVIERT
            versicherungssparteName = "Gesundheit"
            tarifName = "Zahnzusatz Direkt"
            tarifvariante = "Direkt"
            kundeVorname = "Jürgen"
            kundeNachname = "Müller-Lüdenscheidt"
            kundeAnschrift = "Schöne Straße 12, 50678 Köln"
            kundeEmail = "juergen@example.de"
            basisJahrespraemie = BigDecimal("180.00")
            dmnZuschlagJahrEuro = BigDecimal("60.00")
            berechneteJahrespraemie = BigDecimal("216.00")
            monatsbeitrag = BigDecimal("18.00")
            treuerabattAngewendet = true
            deckungssumme = BigDecimal("5000.00")
            zahlungsweise = Zahlungsweise.MONATLICH
        }

        val vertragService = mock(VertragService::class.java)
        `when`(vertragService.get(42L)).thenReturn(dto)

        val mailService = MailNotificationService(
            mailSender = mock(JavaMailSender::class.java),
            mailEnabled = false,
            fromAddress = "Secure4You AG <service@secure4you.de>"
        )

        val controller = createController(
            vertragService = vertragService,
            mailNotificationService = mailService
        )

        val response = controller.downloadPolicePdf(42L)
        assertEquals(HttpStatus.OK, response.statusCode)
        assertEquals(MediaType.APPLICATION_PDF, response.headers.contentType)
        val bytes = response.body!!
        assertTrue(bytes.size > 500)
        assertEquals("%PDF", String(bytes, 0, 4, StandardCharsets.US_ASCII))

        Loader.loadPDF(bytes).use { doc ->
            val extracted = PDFTextStripper().getText(doc)
            assertTrue(extracted.contains("Zahnzusatz Direkt"), "Tarif fehlt im PDF: $extracted")
            assertTrue(extracted.contains("€"), "Euro-Zeichen fehlt im PDF: $extracted")
            assertTrue(extracted.contains("Müller-Lüdenscheidt"), "Umlaute fehlen im PDF: $extracted")
            assertTrue(extracted.contains("Köln"), "Stadt mit Umlaut fehlt im PDF: $extracted")
            assertTrue(extracted.contains("216,00"), "Berechneter Jahresbeitrag fehlt im PDF: $extracted")
            assertTrue(extracted.contains("18,00"), "Monatsbeitrag fehlt im PDF: $extracted")
            assertTrue(extracted.contains("Treuerabatt"), "Treuerabatt-Hinweis fehlt im PDF: $extracted")
        }
    }

    @Test
    fun `starteAntrag persistiert typisierte Details synchron vor Zeebe-Start fuer alle 5 Sparten`() {
        val gesundheit = Versicherungssparte().apply { id = 1L; name = "Gesundheit" }
        val kfzSparte = Versicherungssparte().apply { id = 2L; name = "KFZ" }
        val sachSparte = Versicherungssparte().apply { id = 3L; name = "Sach" }

        val zahnTarif = Tarif().apply {
            id = 10L; tarifName = "Zahnzusatz Direkt"; tarifvariante = "Direkt"
            basisJahrespraemie = BigDecimal("180.00"); versicherungssparte = gesundheit
        }
        val pflegeTarif = Tarif().apply {
            id = 11L; tarifName = "Pflegezusatz Direkt"; tarifvariante = "Direkt"
            basisJahrespraemie = BigDecimal("320.00"); versicherungssparte = gesundheit
        }
        val kfzTarif = Tarif().apply {
            id = 20L; tarifName = "KFZ-Vollkasko"; tarifvariante = "KFZ_VOLLKASKO"
            basisJahrespraemie = BigDecimal("480.00"); versicherungssparte = kfzSparte
        }
        val hausratTarif = Tarif().apply {
            id = 30L; tarifName = "Hausrat Direkt"; tarifvariante = "Basis"
            basisJahrespraemie = BigDecimal("0.00"); versicherungssparte = sachSparte
        }
        val phvTarif = Tarif().apply {
            id = 31L; tarifName = "Privathaftpflicht Direkt"; tarifvariante = "Single"
            basisJahrespraemie = BigDecimal("0.00"); versicherungssparte = sachSparte
        }
        val sparteRepo = mock(VersicherungssparteRepository::class.java)
        val tarifRepo = mock(TarifRepository::class.java)
        val fahrzeugRepo = mock(FahrzeugRepository::class.java)
        `when`(sparteRepo.findAll()).thenReturn(listOf(gesundheit, kfzSparte, sachSparte))
        `when`(tarifRepo.findByVersicherungssparteId(1L)).thenReturn(listOf(zahnTarif, pflegeTarif))
        `when`(tarifRepo.findByVersicherungssparteId(2L)).thenReturn(listOf(kfzTarif))
        `when`(tarifRepo.findByVersicherungssparteId(3L)).thenReturn(listOf(hausratTarif, phvTarif))
        `when`(fahrzeugRepo.findById("WVWZZZE1ZMP000002")).thenReturn(Optional.empty())
        var savedVehicle: Fahrzeug? = null
        `when`(fahrzeugRepo.save(anyObject(Fahrzeug()))).thenAnswer { invocation ->
            invocation.getArgument<Fahrzeug>(0).also { savedVehicle = it }
        }

        val zahnService = mock(ZahnzusatzDetailsService::class.java)
        val pflegeService = mock(PflegezusatzDetailsService::class.java)
        val kfzService = mock(KfzVersicherungDetailsService::class.java)
        val hausratService = mock(HausratDetailsService::class.java)
        val phvService = mock(PrivathaftpflichtDetailsService::class.java)
        `when`(zahnService.create(anyObject(ZahnzusatzDetailsDTO()))).thenReturn(101L)
        `when`(pflegeService.create(anyObject(PflegezusatzDetailsDTO()))).thenReturn(102L)
        `when`(kfzService.create(anyObject(KfzVersicherungDetailsDTO()))).thenReturn(103L)
        `when`(hausratService.create(anyObject(HausratDetailsDTO()))).thenReturn(104L)
        `when`(phvService.create(anyObject(PrivathaftpflichtDetailsDTO()))).thenReturn(105L)

        val camundaClient = mock(CamundaClient::class.java)
        val step1 = mock(CreateProcessInstanceCommandStep1::class.java)
        val step2 = mock(CreateProcessInstanceCommandStep1.CreateProcessInstanceCommandStep2::class.java)
        val step3 = mock(CreateProcessInstanceCommandStep1.CreateProcessInstanceCommandStep3::class.java)
        @Suppress("UNCHECKED_CAST")
        val future = mock(CamundaFuture::class.java) as CamundaFuture<ProcessInstanceEvent>
        val event = mock(ProcessInstanceEvent::class.java)
        `when`(event.processInstanceKey).thenReturn(555001L)
        `when`(future.join()).thenReturn(event)
        `when`(camundaClient.newCreateInstanceCommand()).thenReturn(step1)
        `when`(step1.bpmnProcessId("BPMS_3_final_prototyp_edit")).thenReturn(step2)
        `when`(step2.latestVersion()).thenReturn(step3)
        @Suppress("UNCHECKED_CAST")
        val varsCaptor = ArgumentCaptor.forClass(Map::class.java) as ArgumentCaptor<Map<String, Any>>
        `when`(step3.variables(varsCaptor.capture())).thenReturn(step3)
        `when`(step3.send()).thenReturn(future)

        val controller = createController(
            camundaClient = camundaClient,
            sparteRepo = sparteRepo,
            tarifRepo = tarifRepo,
            fahrzeugRepo = fahrzeugRepo,
            zahnService = zahnService,
            pflegeService = pflegeService,
            kfzService = kfzService,
            hausratService = hausratService,
            phvService = phvService
        )
        val bonitaetToken = uploadEmptyBonitaetPdf(controller)

        val cases = listOf(
            Triple("zahnzusatz", "zahnzusatzDetailsId", 101L) to AntragRequest().apply {
                vorname = "Mara"; nachname = "Lindqvist"; geburtsdatum = "1991-04-12"
                sparte = "zahnzusatz"; fehlendeZaehneAnzahl = 32
                vorerkrankungenListe = listOf("keine")
            },
            Triple("pflegezusatz", "pflegezusatzDetailsId", 102L) to AntragRequest().apply {
                vorname = "Mara"; nachname = "Lindqvist"; geburtsdatum = "1991-04-12"
                sparte = "pflegezusatz"; pflegegradStatus = "KEINER"
            },
            Triple("KFZ", "kfzVersicherungDetailsId", 103L) to AntragRequest().apply {
                vorname = "Mara"; nachname = "Lindqvist"; geburtsdatum = "1991-04-12"
                sparte = "KFZ"; fin = "WVWZZZE1ZMP000002"; tarifvariante = "KFZ_VOLLKASKO"
                marke = "VW"; modell = "ID.4"
                stellplatz = "CARPORT_STELLPLATZ"
                sfKlasseVollkasko = "SF25"
            },
            Triple("HAUSRAT", "hausratDetailsId", 104L) to AntragRequest().apply {
                vorname = "Mara"; nachname = "Lindqvist"; geburtsdatum = "1991-04-12"
                sparte = "HAUSRAT"; wohnflaecheQm = 80; wohnungslage = "OBERE_ETAGEN"
            },
            Triple("PRIVATHAFTPFLICHT", "privathaftpflichtDetailsId", 105L) to AntragRequest().apply {
                vorname = "Mara"; nachname = "Lindqvist"; geburtsdatum = "1991-04-12"
                sparte = "PRIVATHAFTPFLICHT"; tarifart = "SINGLE"; vorversichererSchadenfrei = true
            }
        )

        for ((expected, req) in cases) {
            val (expectedSparte, expectedIdKey, expectedId) = expected
            req.bonitaetNachweisToken = bonitaetToken
            val resp = controller.starteAntrag(req)
            assertEquals(HttpStatus.OK, resp.statusCode, "Start fehlgeschlagen für $expectedSparte")
            val vars = varsCaptor.value
            assertEquals(expectedSparte, vars["sparte"])
            assertEquals(expectedId, vars[expectedIdKey])
            if (expectedSparte == "KFZ") {
                assertEquals("SF25", vars["sfKlasseVollkasko"])
                assertEquals("WVWZZZE1ZMP000002", savedVehicle?.fin)
                assertEquals(BigDecimal("420.00"), savedVehicle?.basisJahrespreis)
                assertEquals("VW", savedVehicle?.marke)
                assertEquals("ID.4", savedVehicle?.modell)
            }
            if (expectedSparte == "zahnzusatz") {
                assertEquals(32, vars["fehlendeZaehneAnzahl"])
            }
            assertNotNull(vars["basisJahrespraemie"])
            assertTrue(vars["vorerkrankungen"] is List<*>, "vorerkrankungen muss für Multi-Sparten eine Liste sein")
        }

        // Reihenfolge sicherstellen: alle 5 typisierten Detail-Services wurden VOR den jeweiligen Zeebe-Starts gespeichert
        val order = inOrder(zahnService, pflegeService, kfzService, hausratService, phvService, camundaClient)
        order.verify(zahnService).create(anyObject(ZahnzusatzDetailsDTO()))
        order.verify(camundaClient).newCreateInstanceCommand()
        order.verify(pflegeService).create(anyObject(PflegezusatzDetailsDTO()))
        order.verify(camundaClient).newCreateInstanceCommand()
        order.verify(kfzService).create(anyObject(KfzVersicherungDetailsDTO()))
        order.verify(camundaClient).newCreateInstanceCommand()
        order.verify(hausratService).create(anyObject(HausratDetailsDTO()))
        order.verify(camundaClient).newCreateInstanceCommand()
        order.verify(phvService).create(anyObject(PrivathaftpflichtDetailsDTO()))
        order.verify(camundaClient).newCreateInstanceCommand()
    }

    @Test
    fun `treuerabatt bei rueckgewinnung ist streng idempotent und liefert beim zweiten Aufruf 409 CONFLICT`() {
        val kunde = Kunde().apply { kundennummer = "00000001"; vorname = "Mara"; nachname = "Lindqvist" }
        val vertrag = Vertrag().apply {
            id = 77L
            status = VertragsStatus.AKTIVIERT
            kundennummer = kunde
            berechneteJahrespraemie = BigDecimal("200.00")
            treuerabattAngewendet = false
        }

        val vertragRepo = mock(VertragRepository::class.java)
        val vertragService = mock(VertragService::class.java)
        `when`(vertragRepo.findById(77L)).thenReturn(Optional.of(vertrag))

        val discountedDto = VertragDTO().apply {
            id = 77L
            status = VertragsStatus.AKTIVIERT
            berechneteJahrespraemie = BigDecimal("180.00")
            monatsbeitrag = BigDecimal("15.00")
            treuerabattAngewendet = true
        }
        `when`(vertragService.applyTreuerabattOnce(77L))
            .thenReturn(discountedDto)
            .thenThrow(IllegalStateException("Für Vertrag #77 wurde der 10-%-Treuerabatt bereits aktiviert."))

        val camundaClient = mock(CamundaClient::class.java)
        val step1 = mock(CreateProcessInstanceCommandStep1::class.java)
        val step2 = mock(CreateProcessInstanceCommandStep1.CreateProcessInstanceCommandStep2::class.java)
        val step3 = mock(CreateProcessInstanceCommandStep1.CreateProcessInstanceCommandStep3::class.java)
        @Suppress("UNCHECKED_CAST")
        val future = mock(CamundaFuture::class.java) as CamundaFuture<ProcessInstanceEvent>
        val event = mock(ProcessInstanceEvent::class.java)
        `when`(event.processInstanceKey).thenReturn(888001L)
        `when`(future.join()).thenReturn(event)
        `when`(camundaClient.newCreateInstanceCommand()).thenReturn(step1)
        `when`(step1.bpmnProcessId("BPA-C-Rueckgewinnung")).thenReturn(step2)
        `when`(step2.latestVersion()).thenReturn(step3)
        `when`(step3.variables(any<Map<String, Any>>())).thenReturn(step3)
        `when`(step3.send()).thenReturn(future)

        val controller = createController(
            camundaClient = camundaClient,
            vertragRepo = vertragRepo,
            vertragService = vertragService
        )

        val req = KuendigungRequest().apply {
            aktion = "ANGEBOT_ANGENOMMEN"
            kuendigungsgrund = "Preis"
        }

        val first = controller.kuendigeVertrag(77L, req)
        assertEquals(HttpStatus.OK, first.statusCode)
        val firstBody = first.body as KuendigungResponse
        assertTrue(firstBody.treuerabattAngewendet)
        assertEquals(BigDecimal("180.00"), firstBody.berechneteJahrespraemie)

        val second = controller.kuendigeVertrag(77L, req)
        assertEquals(HttpStatus.CONFLICT, second.statusCode)
    }

    private fun createController(
        camundaClient: CamundaClient = mock(CamundaClient::class.java),
        sparteRepo: VersicherungssparteRepository = mock(VersicherungssparteRepository::class.java),
        tarifRepo: TarifRepository = mock(TarifRepository::class.java),
        vertragRepo: VertragRepository = mock(VertragRepository::class.java),
        vertragService: VertragService = mock(VertragService::class.java),
        gesundheitsdatenService: GesundheitsdatenService = mockGesundheitsdatenService(),
        mailNotificationService: MailNotificationService = mock(MailNotificationService::class.java),
        fahrzeugRepo: FahrzeugRepository? = null,
        zahnService: ZahnzusatzDetailsService? = null,
        pflegeService: PflegezusatzDetailsService? = null,
        kfzService: KfzVersicherungDetailsService? = null,
        hausratService: HausratDetailsService? = null,
        phvService: PrivathaftpflichtDetailsService? = null
    ) = AntragRestController(
        camundaClient = camundaClient,
        versicherungssparteRepository = sparteRepo,
        tarifRepository = tarifRepo,
        vertragRepository = vertragRepo,
        vertragService = vertragService,
        schufaPdfParserService = SchufaPdfParserService(),
        gesundheitsdatenService = gesundheitsdatenService,
        mailNotificationService = mailNotificationService,
        onboardingProcessId = "BPMS_3_final_prototyp_edit",
        rueckgewinnungProcessId = "BPA-C-Rueckgewinnung",
        camundaRestAddress = "http://localhost:8080",
        fahrzeugRepository = fahrzeugRepo,
        camundaAutoDeployService = null,
        zahnzusatzDetailsService = zahnService,
        pflegezusatzDetailsService = pflegeService,
        kfzVersicherungDetailsService = kfzService,
        hausratDetailsService = hausratService,
        privathaftpflichtDetailsService = phvService
    )

    private fun <T> anyObject(fallback: T): T {
        any<T>()
        return fallback
    }

    private fun mockGesundheitsdatenService(): GesundheitsdatenService =
        mock(GesundheitsdatenService::class.java).also {
            `when`(it.create(anyObject(GesundheitsdatenDTO()))).thenReturn(81L)
        }

    private fun uploadEmptyBonitaetPdf(controller: AntragRestController): String {
        val pdfBytes = ByteArrayOutputStream().use { output ->
            PDDocument().use { document ->
                document.addPage(PDPage())
                document.save(output)
            }
            output.toByteArray()
        }
        val response = controller.parseSchufaDokument(
            MockMultipartFile("file", "no-score.pdf", "application/pdf", pdfBytes),
            null,
            null,
            null
        )
        assertEquals(HttpStatus.OK, response.statusCode)
        return (response.body as de.thkoeln.bpalab.kundendatensystem.versicherung.service.SchufaExtraktionResult)
            .nachweisToken!!
    }
}
