package de.thkoeln.bpalab.kundendatensystem.versicherung.prototyp

import org.springframework.boot.persistence.autoconfigure.EntityScan
import org.springframework.context.annotation.Configuration
import org.springframework.data.jpa.repository.config.EnableJpaRepositories

@Configuration
@EntityScan("de.thkoeln.bpalab.kundendatensystem.versicherung.prototyp")
@EnableJpaRepositories("de.thkoeln.bpalab.kundendatensystem.versicherung.prototyp")
class PrototypJpaConfig
