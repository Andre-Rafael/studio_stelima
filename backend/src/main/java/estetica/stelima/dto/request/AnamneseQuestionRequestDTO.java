package estetica.stelima.dto.request;

import java.util.List;

import estetica.stelima.model.AnamneseQuestion;
import estetica.stelima.model.enums.TipoResposta;

/**
 * Dados aceitos na criacao/edicao de uma pergunta da anamnese.
 * A ordem e controlada pelo endpoint de reordenacao; "ativa" e opcional
 * (nulo mantem o valor atual na edicao e vira true na criacao).
 */
public record AnamneseQuestionRequestDTO(
        String texto,
        TipoResposta tipo,
        List<String> opcoes,
        Boolean ativa) {

    public AnamneseQuestion toEntity() {
        AnamneseQuestion question = new AnamneseQuestion();
        question.setTexto(texto);
        question.setTipo(tipo);
        question.setOpcoesList(opcoes);
        question.setAtiva(ativa == null || ativa);
        return question;
    }
}
