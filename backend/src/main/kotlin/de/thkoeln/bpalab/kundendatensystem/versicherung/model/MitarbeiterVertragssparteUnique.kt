

package de.thkoeln.bpalab.kundendatensystem.versicherung.model

import de.thkoeln.bpalab.kundendatensystem.versicherung.service.MitarbeiterService
import jakarta.servlet.http.HttpServletRequest
import jakarta.validation.Constraint
import jakarta.validation.ConstraintValidator
import jakarta.validation.ConstraintValidatorContext
import jakarta.validation.Payload
import kotlin.reflect.KClass
import org.springframework.web.servlet.HandlerMapping


/**
 * Validate that the vertragssparte value isn't taken yet.
 */
@Target(AnnotationTarget.FIELD, AnnotationTarget.PROPERTY_GETTER, AnnotationTarget.PROPERTY_SETTER,
    AnnotationTarget.ANNOTATION_CLASS)
@Retention(AnnotationRetention.RUNTIME)
@MustBeDocumented
@Constraint(validatedBy = [MitarbeiterVertragssparteUniqueValidator::class])
annotation class MitarbeiterVertragssparteUnique(
    val message: String = "{Exists.mitarbeiter.vertragssparte}",
    val groups: Array<KClass<*>> = [],
    val payload: Array<KClass<out Payload>> = []
)


class MitarbeiterVertragssparteUniqueValidator(
    private val mitarbeiterService: MitarbeiterService,
    private val request: HttpServletRequest
) : ConstraintValidator<MitarbeiterVertragssparteUnique, Long> {

    override fun isValid(`value`: Long?, cvContext: ConstraintValidatorContext): Boolean {
        if (value == null) {
            // no value present
            return true
        }
        @Suppress("unchecked_cast") val pathVariables =
            (request.getAttribute(HandlerMapping.URI_TEMPLATE_VARIABLES_ATTRIBUTE) as
                    Map<String, String>)
        val currentId = pathVariables["id"]
        if (currentId != null && value ==
            mitarbeiterService.get(currentId.toLong()).vertragssparte) {
            // value hasn't changed
            return true
        }
        return !mitarbeiterService.vertragssparteExists(value)
    }

}
 

