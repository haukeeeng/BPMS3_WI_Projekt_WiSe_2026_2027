

package de.thkoeln.bpalab.kundendatensystem.versicherung.controller

import de.thkoeln.bpalab.kundendatensystem.versicherung.model.VersicherungssparteDTO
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
@RequestMapping("/versicherungsspartes")
class VersicherungssparteController(
    private val versicherungssparteService: VersicherungssparteService
) {

    @GetMapping
    fun list(model: Model): String {
        model.addAttribute("versicherungsspartes", versicherungssparteService.findAll())
        return "versicherungssparte/list"
    }

    @GetMapping("/add")
    fun add(@ModelAttribute("versicherungssparte") versicherungssparteDTO: VersicherungssparteDTO):
            String = "versicherungssparte/add"

    @PostMapping("/add")
    fun add(
        @ModelAttribute("versicherungssparte") @Valid
        versicherungssparteDTO: VersicherungssparteDTO,
        bindingResult: BindingResult,
        redirectAttributes: RedirectAttributes
    ): String {
        if (bindingResult.hasErrors()) {
            return "versicherungssparte/add"
        }
        versicherungssparteService.create(versicherungssparteDTO)
        redirectAttributes.addFlashAttribute(WebUtils.MSG_SUCCESS,
            WebUtils.getMessage("versicherungssparte.create.success"))
        return "redirect:/versicherungsspartes"
    }

    @GetMapping("/edit/{id}")
    fun edit(@PathVariable(name = "id") id: Long, model: Model): String {
        model.addAttribute("versicherungssparte", versicherungssparteService.get(id))
        return "versicherungssparte/edit"
    }

    @PostMapping("/edit/{id}")
    fun edit(
        @PathVariable(name = "id") id: Long,
        @ModelAttribute("versicherungssparte") @Valid
        versicherungssparteDTO: VersicherungssparteDTO,
        bindingResult: BindingResult,
        redirectAttributes: RedirectAttributes
    ): String {
        if (bindingResult.hasErrors()) {
            return "versicherungssparte/edit"
        }
        versicherungssparteService.update(id, versicherungssparteDTO)
        redirectAttributes.addFlashAttribute(WebUtils.MSG_SUCCESS,
            WebUtils.getMessage("versicherungssparte.update.success"))
        return "redirect:/versicherungsspartes"
    }

    @PostMapping("/delete/{id}")
    fun delete(@PathVariable(name = "id") id: Long, redirectAttributes: RedirectAttributes):
            String {
        try {
            versicherungssparteService.delete(id)
            redirectAttributes.addFlashAttribute(WebUtils.MSG_INFO,
                WebUtils.getMessage("versicherungssparte.delete.success"))
        } catch (referencedException: ReferencedException) {
            redirectAttributes.addFlashAttribute(WebUtils.MSG_ERROR,
                WebUtils.getMessage(referencedException.key!!,
                    *referencedException.params.toTypedArray()))
        }
        return "redirect:/versicherungsspartes"
    }

}


