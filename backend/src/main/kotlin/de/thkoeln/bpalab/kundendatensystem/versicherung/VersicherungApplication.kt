package de.thkoeln.bpalab.kundendatensystem.versicherung

import org.springframework.boot.CommandLineRunner
import org.springframework.boot.autoconfigure.SpringBootApplication
import org.springframework.boot.runApplication


@SpringBootApplication
class VersicherungApplication : CommandLineRunner {
    override fun run(vararg args: String) {
    }
}

fun main(args: Array<String>) {
    runApplication<VersicherungApplication>(*args)
}
