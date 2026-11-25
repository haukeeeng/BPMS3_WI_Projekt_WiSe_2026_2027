package de.thkoeln.bpalab.kundendatensystem.versicherung.controller

import de.thkoeln.bpalab.kundendatensystem.versicherung.model.VertragDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.model.VertragsStatus
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.KundeService
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.VersicherungssparteService
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.VertragService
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
@RequestMapping("/vertrags")
class VertragController(
    private val vertragService: VertragService,
    private val kundeService: KundeService,
    private val versicherungssparteService: VersicherungssparteService
) {

    @ModelAttribute
    fun prepareContext(model: Model) {
        model.addAttribute("statusValues", VertragsStatus.values())
        model.addAttribute("kundennummerValues", kundeService.getKundeValues())
        model.addAttribute("vertragssparteValues",
                versicherungssparteService.getVersicherungssparteValues())
    }

    @GetMapping
    fun list(model: Model): String {
        model.addAttribute("vertrags", vertragService.findAll())
        return "vertrag/list"
    }

    @GetMapping("/add")
    fun add(@ModelAttribute("vertrag") vertragDTO: VertragDTO): String = "vertrag/add"

    @PostMapping("/add")
    fun add(
        @ModelAttribute("vertrag") @Valid vertragDTO: VertragDTO,
        bindingResult: BindingResult,
        redirectAttributes: RedirectAttributes
    ): String {
        if (bindingResult.hasErrors()) {
            return "vertrag/add"
        }
        vertragService.create(vertragDTO)
        redirectAttributes.addFlashAttribute(WebUtils.MSG_SUCCESS,
                WebUtils.getMessage("vertrag.create.success"))
        return "redirect:/vertrags"
    }

    @GetMapping("/edit/{id}")
    fun edit(@PathVariable(name = "id") id: Long, model: Model): String {
        model.addAttribute("vertrag", vertragService.get(id))
        return "vertrag/edit"
    }

    @PostMapping("/edit/{id}")
    fun edit(
        @PathVariable(name = "id") id: Long,
        @ModelAttribute("vertrag") @Valid vertragDTO: VertragDTO,
        bindingResult: BindingResult,
        redirectAttributes: RedirectAttributes
    ): String {
        if (bindingResult.hasErrors()) {
            return "vertrag/edit"
        }
        vertragService.update(id, vertragDTO)
        redirectAttributes.addFlashAttribute(WebUtils.MSG_SUCCESS,
                WebUtils.getMessage("vertrag.update.success"))
        return "redirect:/vertrags"
    }

    @PostMapping("/delete/{id}")
    fun delete(@PathVariable(name = "id") id: Long, redirectAttributes: RedirectAttributes):
            String {
        vertragService.delete(id)
        redirectAttributes.addFlashAttribute(WebUtils.MSG_INFO,
                WebUtils.getMessage("vertrag.delete.success"))
        return "redirect:/vertrags"
    }

}
