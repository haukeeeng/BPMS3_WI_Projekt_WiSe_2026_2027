package de.thkoeln.bpalab.kundendatensystem.versicherung.controller

import de.thkoeln.bpalab.kundendatensystem.versicherung.model.KundeDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.KundeService
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.MitarbeiterService
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.VertragService
import de.thkoeln.bpalab.kundendatensystem.versicherung.util.ReferencedException
import de.thkoeln.bpalab.kundendatensystem.versicherung.util.WebUtils
import jakarta.validation.Valid
import org.springframework.stereotype.Controller
import org.springframework.ui.Model
import org.springframework.validation.BindingResult
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.ModelAttribute
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.servlet.mvc.support.RedirectAttributes


@Controller
@RequestMapping("/kundes")
class KundeController(
    private val kundeService: KundeService,
    private val mitarbeiterService: MitarbeiterService,
    private val vertragService: VertragService
) {

    @ModelAttribute
    fun prepareContext(model: Model) {
        model.addAttribute("vertriebsmitarbeiterValues", mitarbeiterService.getMitarbeiterValues())
        model.addAttribute("vertraegeValues", vertragService.getVertragValues())
    }

    @GetMapping
    fun list(model: Model): String {
        model.addAttribute("kundes", kundeService.findAll())
        return "kunde/list"
    }

    @GetMapping("/add")
    fun add(@ModelAttribute("kunde") kundeDTO: KundeDTO): String = "kunde/add"

    @PostMapping("/add")
    fun add(
        @ModelAttribute("kunde") @Valid kundeDTO: KundeDTO,
        bindingResult: BindingResult,
        redirectAttributes: RedirectAttributes
    ): String {
        if (bindingResult.hasErrors()) {
            return "kunde/add"
        }
        kundeService.create(kundeDTO)
        redirectAttributes.addFlashAttribute(WebUtils.MSG_SUCCESS,
                WebUtils.getMessage("kunde.create.success"))
        return "redirect:/kundes"
    }

    @GetMapping("/edit/{kundennummer}")
    fun edit(@PathVariable(name = "kundennummer") kundennummer: String, model: Model): String {
        model.addAttribute("kunde", kundeService.get(kundennummer))
        return "kunde/edit"
    }

    @PostMapping("/edit/{kundennummer}")
    fun edit(
        @PathVariable(name = "kundennummer") kundennummer: String,
        @ModelAttribute("kunde") @Valid kundeDTO: KundeDTO,
        bindingResult: BindingResult,
        redirectAttributes: RedirectAttributes
    ): String {
        if (bindingResult.hasErrors()) {
            return "kunde/edit"
        }
        kundeService.update(kundennummer, kundeDTO)
        redirectAttributes.addFlashAttribute(WebUtils.MSG_SUCCESS,
                WebUtils.getMessage("kunde.update.success"))
        return "redirect:/kundes"
    }

    @PostMapping("/delete/{kundennummer}")
    fun delete(@PathVariable(name = "kundennummer") kundennummer: String,
            redirectAttributes: RedirectAttributes): String {
        try {
            kundeService.delete(kundennummer)
            redirectAttributes.addFlashAttribute(WebUtils.MSG_INFO,
                    WebUtils.getMessage("kunde.delete.success"))
        } catch (referencedException: ReferencedException) {
            redirectAttributes.addFlashAttribute(WebUtils.MSG_ERROR,
                    WebUtils.getMessage(referencedException.key!!,
                    *referencedException.params.toTypedArray()))
        }
        return "redirect:/kundes"
    }

}
