package de.thkoeln.bpalab.kundendatensystem.versicherung.controller

import de.thkoeln.bpalab.kundendatensystem.versicherung.model.GesundheitsdatenDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.GesundheitsdatenService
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
@RequestMapping("/gesundheitsdatens")
class GesundheitsdatenController(
    private val gesundheitsdatenService: GesundheitsdatenService
) {

    @GetMapping
    fun list(model: Model): String {
        model.addAttribute("gesundheitsdatens", gesundheitsdatenService.findAll())
        return "gesundheitsdaten/list"
    }

    @GetMapping("/add")
    fun add(@ModelAttribute("gesundheitsdaten") gesundheitsdatenDTO: GesundheitsdatenDTO): String {
        return "gesundheitsdaten/add"
    }

    @PostMapping("/add")
    fun add(
        @ModelAttribute("gesundheitsdaten") @Valid gesundheitsdatenDTO: GesundheitsdatenDTO,
        bindingResult: BindingResult,
        redirectAttributes: RedirectAttributes
    ): String {
        if (bindingResult.hasErrors()) {
            return "gesundheitsdaten/add"
        }
        gesundheitsdatenService.create(gesundheitsdatenDTO)
        redirectAttributes.addFlashAttribute(
            WebUtils.MSG_SUCCESS,
            WebUtils.getMessage("gesundheitsdaten.create.success")
        )
        return "redirect:/gesundheitsdatens"
    }

    @GetMapping("/edit/{id}")
    fun edit(@PathVariable(name = "id") id: Long, model: Model): String {
        model.addAttribute("gesundheitsdaten", gesundheitsdatenService.get(id))
        return "gesundheitsdaten/edit"
    }

    @PostMapping("/edit/{id}")
    fun edit(
        @PathVariable(name = "id") id: Long,
        @ModelAttribute("gesundheitsdaten") @Valid gesundheitsdatenDTO: GesundheitsdatenDTO,
        bindingResult: BindingResult,
        redirectAttributes: RedirectAttributes
    ): String {
        if (bindingResult.hasErrors()) {
            return "gesundheitsdaten/edit"
        }
        gesundheitsdatenService.update(id, gesundheitsdatenDTO)
        redirectAttributes.addFlashAttribute(
            WebUtils.MSG_SUCCESS,
            WebUtils.getMessage("gesundheitsdaten.update.success")
        )
        return "redirect:/gesundheitsdatens"
    }

    @PostMapping("/delete/{id}")
    fun delete(
        @PathVariable(name = "id") id: Long,
        redirectAttributes: RedirectAttributes
    ): String {
        gesundheitsdatenService.delete(id)
        redirectAttributes.addFlashAttribute(
            WebUtils.MSG_INFO,
            WebUtils.getMessage("gesundheitsdaten.delete.success")
        )
        return "redirect:/gesundheitsdatens"
    }
}