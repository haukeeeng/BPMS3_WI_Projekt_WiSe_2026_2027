package de.thkoeln.bpalab.kundendatensystem.versicherung.config

import org.springframework.boot.jackson.autoconfigure.JsonMapperBuilderCustomizer
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import tools.jackson.databind.DeserializationFeature
import tools.jackson.databind.MapperFeature


@Configuration
class JacksonConfig {

    @Bean
    fun jacksonCustomizer(): JsonMapperBuilderCustomizer =
            JsonMapperBuilderCustomizer { jsonMapperBuilder -> jsonMapperBuilder
            .disable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES)
            .disable(DeserializationFeature.ACCEPT_FLOAT_AS_INT)
            .disable(MapperFeature.SORT_PROPERTIES_ALPHABETICALLY) }

}
