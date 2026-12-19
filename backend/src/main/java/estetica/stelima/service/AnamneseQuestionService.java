package estetica.stelima.service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import estetica.stelima.model.AnamneseQuestion;
import estetica.stelima.model.enums.TipoResposta;
import estetica.stelima.repository.AnamneseQuestionRepository;

@Service
public class AnamneseQuestionService {

    private static final Logger log = LoggerFactory.getLogger(AnamneseQuestionService.class);

    @Autowired
    AnamneseQuestionRepository questionRepository;

    /**
     * Valida texto, tipo e opcoes. Multipla escolha exige ao menos duas
     * opcoes distintas; os outros tipos nao guardam opcoes.
     */
    private void validateAndNormalize(AnamneseQuestion question) {
        if (question.getTexto() == null || question.getTexto().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe o texto da pergunta.");
        }
        question.setTexto(question.getTexto().trim());
        if (question.getTipo() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe o tipo de resposta da pergunta.");
        }
        if (question.getTipo() != TipoResposta.MULTIPLA_ESCOLHA) {
            question.setOpcoes(null);
            return;
        }
        Set<String> options = new LinkedHashSet<>();
        for (String option : question.getOpcoesList()) {
            String clean = option == null ? "" : option.replaceAll("\\s+", " ").trim();
            if (!clean.isEmpty()) {
                options.add(clean);
            }
        }
        if (options.size() < 2) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Perguntas de multipla escolha precisam de ao menos duas opcoes.");
        }
        question.setOpcoesList(new ArrayList<>(options));
    }

    @Transactional
    public AnamneseQuestion createQuestion(AnamneseQuestion question) {
        validateAndNormalize(question);
        int nextOrder = questionRepository.findAll().stream()
                .mapToInt(AnamneseQuestion::getOrdem)
                .max()
                .orElse(-1) + 1;
        question.setId(null);
        question.setOrdem(nextOrder);
        question.setCriadoEm(LocalDateTime.now());
        question.setAtualizadoEm(LocalDateTime.now());
        AnamneseQuestion saved = questionRepository.save(question);
        log.info("Pergunta de anamnese criada: {}", saved.getId());
        return saved;
    }

    /**
     * Atualiza a pergunta. Fichas ja preenchidas nao sao afetadas, pois
     * guardam uma copia do texto da pergunta.
     */
    @Transactional
    public AnamneseQuestion updateQuestion(UUID id, AnamneseQuestion data, Boolean ativa) {
        AnamneseQuestion found = getQuestionById(id);
        validateAndNormalize(data);
        found.setTexto(data.getTexto());
        found.setTipo(data.getTipo());
        found.setOpcoes(data.getOpcoes());
        if (ativa != null) {
            found.setAtiva(ativa);
        }
        found.setAtualizadoEm(LocalDateTime.now());
        return questionRepository.save(found);
    }

    /** Desativa a pergunta: ela some das novas fichas, mas as antigas continuam integras. */
    @Transactional
    public void deactivateQuestion(UUID id) {
        AnamneseQuestion found = getQuestionById(id);
        found.setAtiva(false);
        found.setAtualizadoEm(LocalDateTime.now());
        questionRepository.save(found);
        log.info("Pergunta de anamnese desativada: {}", id);
    }

    /**
     * Reordena as perguntas conforme a lista de ids. Perguntas que nao
     * estiverem na lista vao para o final, mantendo a ordem relativa atual.
     */
    @Transactional
    public List<AnamneseQuestion> reorder(List<UUID> ids) {
        List<AnamneseQuestion> all = questionRepository.findAllByOrderByOrdemAsc();
        Map<UUID, AnamneseQuestion> byId = all.stream()
                .collect(Collectors.toMap(AnamneseQuestion::getId, Function.identity()));
        List<AnamneseQuestion> ordered = new ArrayList<>();
        Set<UUID> seen = new LinkedHashSet<>();
        for (UUID id : ids == null ? List.<UUID>of() : ids) {
            AnamneseQuestion q = byId.get(id);
            if (q == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Pergunta nao encontrada: " + id);
            }
            if (seen.add(id)) {
                ordered.add(q);
            }
        }
        for (AnamneseQuestion q : all) {
            if (!seen.contains(q.getId())) {
                ordered.add(q);
            }
        }
        for (int i = 0; i < ordered.size(); i++) {
            ordered.get(i).setOrdem(i);
        }
        return questionRepository.saveAll(ordered);
    }

    public AnamneseQuestion getQuestionById(UUID id) {
        return questionRepository.findById(id).orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pergunta nao encontrada: " + id));
    }

    public List<AnamneseQuestion> getAllQuestions(boolean onlyActive) {
        return questionRepository.findAllByOrderByOrdemAsc().stream()
                .filter(q -> !onlyActive || q.isAtiva())
                .toList();
    }
}
