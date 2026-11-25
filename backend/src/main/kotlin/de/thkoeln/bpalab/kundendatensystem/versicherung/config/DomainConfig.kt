package de.thkoeln.bpalab.kundendatensystem.versicherung.config

import org.springframework.boot.persistence.autoconfigure.EntityScan
import org.springframework.context.annotation.Configuration
import org.springframework.data.jpa.repository.config.EnableJpaRepositories
import org.springframework.transaction.annotation.EnableTransactionManagement


@Configuration
@EntityScan("de.thkoeln.bpalab.kundendatensystem.versicherung.domain")
@EnableJpaRepositories("de.thkoeln.bpalab.kundendatensystem.versicherung.repos")
@EnableTransactionManagement
class DomainConfig
