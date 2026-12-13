package de.thkoeln.bpalab.kundendatensystem.versicherung.controller

import de.thkoeln.bpalab.kundendatensystem.versicherung.model.TarifDTO
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.TarifService
import de.thkoeln.bpalab.kundendatensystem.versicherung.service.VersicherungssparteService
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
@RequestMapping("/tarifs")
class TarifController(
    private val tarifService: TarifService,
    private val versicherungssparteService: VersicherungssparteService
) {

    @ModelAttribute("versicherungssparteIdValues")
    fun versicherungssparteIdValues(): Map<Long, String> {
        return versicherungssparteService.findAll()
            .filter { it.id != null }
            .associate { sparte ->
                sparte.id!! to (sparte.name ?: "Sparte #${sparte.id}")
            }
    }

    @GetMapping
    fun list(model: Model): String {
        model.addAttribute("tarifs", tarifService.findAll())
        return "tarif/list"
    }

    @GetMapping("/add")
    fun add(@ModelAttribute("tarif") tarif: TarifDTO): String = "tarif/add"

    @PostMapping("/add")
    fun add(
        @ModelAttribute("tarif") @Valid tarif: TarifDTO,
        bindingResult: BindingResult,
        redirectAttributes: RedirectAttributes
    ): String {
        if (bindingResult.hasErrors()) {
            return "tarif/add"
        }
        tarifService.create(tarif)
        redirectAttributes.addFlashAttribute(
            WebUtils.MSG_SUCCESS,
            WebUtils.getMessage("tarif.create.success")
        )
        return "redirect:/tarifs"
    }

    @GetMapping("/edit/{id}")
    fun edit(@PathVariable(name = "id") id: Long, model: Model): String {
        model.addAttribute("tarif", tarifService.get(id))
        return "tarif/edit"
    }

    @PostMapping("/edit/{id}")
    fun edit(
        @PathVariable(name = "id") id: Long,
        @ModelAttribute("tarif") @Valid tarif: TarifDTO,
        bindingResult: BindingResult,
        redirectAttributes: RedirectAttributes
    ): String {
        if (bindingResult.hasErrors()) {
            return "tarif/edit"
        }
        tarifService.update(id, tarif)
        redirectAttributes.addFlashAttribute(
            WebUtils.MSG_SUCCESS,
            WebUtils.getMessage("tarif.update.success")
        )
        return "redirect:/tarifs"
    }

    @PostMapping("/delete/{id}")
    fun delete(@PathVariable(name = "id") id: Long, redirectAttributes: RedirectAttributes): String {
        tarifService.delete(id)
        redirectAttributes.addFlashAttribute(
            WebUtils.MSG_INFO,
            WebUtils.getMessage("tarif.delete.success")
        )
        return "redirect:/tarifs"
    }
}