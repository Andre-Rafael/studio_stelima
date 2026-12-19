package estetica.stelima.service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import estetica.stelima.dto.request.AnamneseFormRequestDTO;
import estetica.stelima.model.AnamneseAnswer;
import estetica.stelima.model.AnamneseForm;
import estetica.stelima.model.AnamneseQuestion;
import estetica.stelima.model.Client;
import estetica.stelima.repository.AnamneseFormRepository;

/**
 * Fichas de anamnese das clientes.
 *
 * Atencao: respostas sao dados de saude. Nao registre o conteudo delas em
 * logs nem em mensagens de erro.
 */
@Service
public class AnamneseFormService {

    private static final Logger log = LoggerFactory.getLogger(AnamneseFormService.class);

    @Autowired
    AnamneseFormRepository formRepository;

    @Autowired
    AnamneseQuestionService questionService;

    @Autowired
    ClientService clientService;

    /** Garante que a resposta e valida para o tipo/opcoes copiados na resposta. */
    private void validateAnswer(AnamneseAnswer answer) {
        String value = answer.getResposta();
        switch (answer.getTipo()) {
            case SIM_NAO -> {
                if (!value.equals("SIM") && !value.equals("NAO")) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                            "Resposta invalida para a pergunta \"" + answer.getPerguntaTexto() + "\": use SIM ou NAO.");
                }
            }
            case MULTIPLA_ESCOLHA -> {
                if (!AnamneseQuestion.splitOptions(answer.getOpcoes()).contains(value)) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                            "Resposta invalida para a pergunta \"" + answer.getPerguntaTexto()
                                    + "\": escolha uma das opcoes.");
                }
            }
            case TEXTO -> {
                // texto livre
            }
        }
    }

    /**
     * Aplica as respostas na ficha. Respostas ja existentes mantem a copia do
     * texto da pergunta de quando foram criadas; perguntas respondidas pela
     * primeira vez sao copiadas agora (e precisam estar ativas). Respostas em
     * branco nao sao guardadas.
     */
    private void applyAnswers(AnamneseForm form, List<AnamneseFormRequestDTO.Answer> requested) {
        Map<UUID, AnamneseAnswer> existing = new HashMap<>();
        for (AnamneseAnswer a : form.getRespostas()) {
            if (a.getPerguntaId() != null) {
                existing.put(a.getPerguntaId(), a);
            }
        }

        List<AnamneseAnswer> result = new ArrayList<>();
        Set<UUID> seen = new HashSet<>();
        for (AnamneseFormRequestDTO.Answer req : requested == null ? List.<AnamneseFormRequestDTO.Answer>of() : requested) {
            if (req == null || req.perguntaId() == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Resposta sem pergunta informada.");
            }
            if (!seen.add(req.perguntaId())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Pergunta respondida mais de uma vez.");
            }
            String value = req.resposta() == null ? "" : req.resposta().trim();
            if (value.isEmpty()) {
                continue;
            }

            AnamneseAnswer answer = existing.get(req.perguntaId());
            if (answer == null) {
                AnamneseQuestion question = questionService.getQuestionById(req.perguntaId());
                if (!question.isAtiva()) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                            "A pergunta \"" + question.getTexto() + "\" esta inativa.");
                }
                answer = new AnamneseAnswer();
                answer.setFicha(form);
                answer.setPerguntaId(question.getId());
                answer.setPerguntaTexto(question.getTexto());
                answer.setTipo(question.getTipo());
                answer.setOpcoes(question.getOpcoes());
                answer.setOrdem(question.getOrdem());
            }
            answer.setResposta(value);
            validateAnswer(answer);
            result.add(answer);
        }

        // Mantem a mesma colecao para o orphanRemoval apagar as respostas retiradas.
        form.getRespostas().clear();
        form.getRespostas().addAll(result);
    }

    private static String cleanText(String text) {
        return text == null || text.isBlank() ? null : text.trim();
    }

    @Transactional
    public AnamneseForm createForm(UUID clientId, AnamneseFormRequestDTO request) {
        Client client = clientService.getClientById(clientId);
        AnamneseForm form = new AnamneseForm();
        form.setCliente(client);
        form.setObservacoes(cleanText(request.observacoes()));
        applyAnswers(form, request.respostas());
        form.setCriadoEm(LocalDateTime.now());
        form.setAtualizadoEm(LocalDateTime.now());
        AnamneseForm saved = formRepository.save(form);
        log.info("Ficha de anamnese criada: {} (cliente {})", saved.getId(), clientId);
        return saved;
    }

    @Transactional
    public AnamneseForm updateForm(UUID formId, AnamneseFormRequestDTO request) {
        AnamneseForm form = getFormById(formId);
        form.setObservacoes(cleanText(request.observacoes()));
        applyAnswers(form, request.respostas());
        form.setAtualizadoEm(LocalDateTime.now());
        log.info("Ficha de anamnese atualizada: {}", formId);
        return formRepository.save(form);
    }

    @Transactional
    public void deleteForm(UUID formId) {
        formRepository.delete(getFormById(formId));
        log.info("Ficha de anamnese removida: {}", formId);
    }

    public AnamneseForm getFormById(UUID formId) {
        return formRepository.findById(formId).orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Ficha de anamnese nao encontrada: " + formId));
    }

    public List<AnamneseForm> getFormsByClient(UUID clientId) {
        clientService.getClientById(clientId);
        return formRepository.findByClienteIdOrderByCriadoEmDesc(clientId);
    }
}
