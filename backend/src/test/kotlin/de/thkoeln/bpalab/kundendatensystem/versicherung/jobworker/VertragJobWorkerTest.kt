package de.thkoeln.bpalab.kundendatensystem.versicherung.jobworker

import de.thkoeln.bpalab.kundendatensystem.versicherung.service.VertragService
import io.camunda.client.api.response.ActivatedJob
import io.camunda.client.api.worker.JobClient
import org.junit.jupiter.api.Assertions.assertThrows
import org.junit.jupiter.api.Test
import org.mockito.Mockito

class VertragJobWorkerTest {

    @Test
    fun `invalid supplied tariff ID fails instead of silently omitting it`() {
        val job = Mockito.mock(ActivatedJob::class.java)
        Mockito.`when`(job.type).thenReturn("create-vertrag")
        Mockito.`when`(job.variables).thenReturn("{}")
        Mockito.`when`(job.variablesAsMap).thenReturn(
            mutableMapOf<String, Any>("tarifID" to "not-a-number")
        )

        val vertragService = Mockito.mock(VertragService::class.java)

        assertThrows(IllegalArgumentException::class.java) {
            CreateVertragJobHandler(vertragService).handle(
                Mockito.mock(JobClient::class.java),
                job
            )
        }

        Mockito.verifyNoInteractions(vertragService)
    }
}
