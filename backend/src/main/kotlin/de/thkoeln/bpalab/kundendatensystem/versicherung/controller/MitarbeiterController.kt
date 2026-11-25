

package de.thkoeln.bpalab.kundendatensystem.versicherung.controller

import de.thkoeln.bpalab.kundendatensystem.versicherung.model.MitarbeiterDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.MitarbeiterService
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.VersicherungssparteService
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
@RequestMapping("/mitarbeiters")
class MitarbeiterController(
    private val mitarbeiterService: MitarbeiterService,
    private val versicherungssparteService: VersicherungssparteService
) {

    @ModelAttribute
    fun prepareContext(model: Model) {
        model.addAttribute("vertragssparteValues",
            versicherungssparteService.getVersicherungssparteValues())
    }

    @GetMapping
    fun list(model: Model): String {
        model.addAttribute("mitarbeiters", mitarbeiterService.findAll())
        return "mitarbeiter/list"
    }

    @GetMapping("/add")
    fun add(@ModelAttribute("mitarbeiter") mitarbeiterDTO: MitarbeiterDTO): String =
        "mitarbeiter/add"

    @PostMapping("/add")
    fun add(
        @ModelAttribute("mitarbeiter") @Valid mitarbeiterDTO: MitarbeiterDTO,
        bindingResult: BindingResult,
        redirectAttributes: RedirectAttributes
    ): String {
        if (bindingResult.hasErrors()) {
            return "mitarbeiter/add"
        }
        mitarbeiterService.create(mitarbeiterDTO)
        redirectAttributes.addFlashAttribute(WebUtils.MSG_SUCCESS,
            WebUtils.getMessage("mitarbeiter.create.success"))
        return "redirect:/mitarbeiters"
    }

    @GetMapping("/edit/{id}")
    fun edit(@PathVariable(name = "id") id: Long, model: Model): String {
        model.addAttribute("mitarbeiter", mitarbeiterService.get(id))
        return "mitarbeiter/edit"
    }

    @PostMapping("/edit/{id}")
    fun edit(
        @PathVariable(name = "id") id: Long,
        @ModelAttribute("mitarbeiter") @Valid mitarbeiterDTO: MitarbeiterDTO,
        bindingResult: BindingResult,
        redirectAttributes: RedirectAttributes
    ): String {
        if (bindingResult.hasErrors()) {
            return "mitarbeiter/edit"
        }
        mitarbeiterService.update(id, mitarbeiterDTO)
        redirectAttributes.addFlashAttribute(WebUtils.MSG_SUCCESS,
            WebUtils.getMessage("mitarbeiter.update.success"))
        return "redirect:/mitarbeiters"
    }

    @PostMapping("/delete/{id}")
    fun delete(@PathVariable(name = "id") id: Long, redirectAttributes: RedirectAttributes):
            String {
        try {
            mitarbeiterService.delete(id)
            redirectAttributes.addFlashAttribute(WebUtils.MSG_INFO,
                WebUtils.getMessage("mitarbeiter.delete.success"))
        } catch (referencedException: ReferencedException) {
            redirectAttributes.addFlashAttribute(WebUtils.MSG_ERROR,
                WebUtils.getMessage(referencedException.key!!,
                    *referencedException.params.toTypedArray()))
        }
        return "redirect:/mitarbeiters"
    }

}


