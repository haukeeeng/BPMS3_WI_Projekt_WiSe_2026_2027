package de.thkoeln.bpalab.kundendatensystem.versicherung.jobworker

import de.thkoeln.bpalab.kundendatensystem.versicherung.model.KundeDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.KundeService
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.MitarbeiterService
import io.camunda.client.api.response.ActivatedJob
import io.camunda.client.api.worker.JobClient
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Test
import org.mockito.Mockito

class KundeJobWorkerTest {

    @Test
    fun `CreateKundeJobHandler maps the optional telephone number`() {
        var savedCustomer: KundeDTO? = null
        val kundeService = Mockito.mock(KundeService::class.java) { invocation ->
            when (invocation.method.name) {
                "create" -> {
                    savedCustomer = invocation.getArgument(0)
                    "00000001"
                }
                "get" -> KundeDTO("00000001")
                else -> Mockito.RETURNS_DEFAULTS.answer(invocation)
            }
        }
        val mitarbeiterService = Mockito.mock(MitarbeiterService::class.java)

        val job = Mockito.mock(ActivatedJob::class.java)
        Mockito.`when`(job.type).thenReturn("create-kunde")
        Mockito.`when`(job.key).thenReturn(31L)
        Mockito.`when`(job.variablesAsMap).thenReturn(
            mutableMapOf<String, Any>(
                "vorname" to "Mara",
                "nachname" to "Lindqvist",
                "geburtsdatum" to "1991-04-12",
                "email" to "mara@example.de",
                "telefonnummer" to "+49 221 123456",
                "mitarbeiter" to "1"
            )
        )
        val client = Mockito.mock(JobClient::class.java, Mockito.RETURNS_DEEP_STUBS)

        CreateKundeJobHandler(kundeService, mitarbeiterService).handle(client, job)

        assertEquals("+49 221 123456", savedCustomer?.telefonnummer)
    }
}
