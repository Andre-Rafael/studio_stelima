package estetica.stelima.controllers;

import java.util.List;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import estetica.stelima.dto.request.AnamneseFormRequestDTO;
import estetica.stelima.dto.request.AnamneseQuestionRequestDTO;
import estetica.stelima.dto.response.AnamneseFormResponseDTO;
import estetica.stelima.dto.response.AnamneseQuestionResponseDTO;
import estetica.stelima.service.AnamneseFormService;
import estetica.stelima.service.AnamneseQuestionService;

@RestController
@RequestMapping("/anamnese")
public class AnamneseController {

    @Autowired
    AnamneseQuestionService questionService;

    @Autowired
    AnamneseFormService formService;

    /* ---------- Perguntas ---------- */

    @GetMapping("/pergunta")
    public List<AnamneseQuestionResponseDTO> getQuestions(
            @RequestParam(name = "ativas", defaultValue = "false") boolean onlyActive) {
        return questionService.getAllQuestions(onlyActive).stream()
                .map(AnamneseQuestionResponseDTO::fromEntity)
                .toList();
    }

    @PostMapping("/pergunta")
    public AnamneseQuestionResponseDTO createQuestion(@RequestBody AnamneseQuestionRequestDTO request) {
        return AnamneseQuestionResponseDTO.fromEntity(questionService.createQuestion(request.toEntity()));
    }

    @PutMapping("/pergunta/{id}")
    public AnamneseQuestionResponseDTO updateQuestion(@PathVariable("id") UUID id,
            @RequestBody AnamneseQuestionRequestDTO request) {
        return AnamneseQuestionResponseDTO.fromEntity(
                questionService.updateQuestion(id, request.toEntity(), request.ativa()));
    }

    /** Desativa a pergunta (nao apaga: fichas antigas continuam integras). */
    @DeleteMapping("/pergunta/{id}")
    public void deactivateQuestion(@PathVariable("id") UUID id) {
        questionService.deactivateQuestion(id);
    }

    /** Recebe a lista de ids na nova ordem. */
    @PutMapping("/pergunta/ordem")
    public List<AnamneseQuestionResponseDTO> reorderQuestions(@RequestBody List<UUID> ids) {
        return questionService.reorder(ids).stream()
                .map(AnamneseQuestionResponseDTO::fromEntity)
                .toList();
    }

    /* ---------- Fichas ---------- */

    @GetMapping("/cliente/{clientId}")
    public List<AnamneseFormResponseDTO> getFormsByClient(@PathVariable("clientId") UUID clientId) {
        return formService.getFormsByClient(clientId).stream()
                .map(AnamneseFormResponseDTO::fromEntity)
                .toList();
    }

    @PostMapping("/cliente/{clientId}")
    public AnamneseFormResponseDTO createForm(@PathVariable("clientId") UUID clientId,
            @RequestBody AnamneseFormRequestDTO request) {
        return AnamneseFormResponseDTO.fromEntity(formService.createForm(clientId, request));
    }

    @GetMapping("/ficha/{id}")
    public AnamneseFormResponseDTO getForm(@PathVariable("id") UUID id) {
        return AnamneseFormResponseDTO.fromEntity(formService.getFormById(id));
    }

    @PutMapping("/ficha/{id}")
    public AnamneseFormResponseDTO updateForm(@PathVariable("id") UUID id,
            @RequestBody AnamneseFormRequestDTO request) {
        return AnamneseFormResponseDTO.fromEntity(formService.updateForm(id, request));
    }

    @DeleteMapping("/ficha/{id}")
    public void deleteForm(@PathVariable("id") UUID id) {
        formService.deleteForm(id);
    }
}
