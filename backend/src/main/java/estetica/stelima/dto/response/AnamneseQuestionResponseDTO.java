package estetica.stelima.dto.response;

import java.util.List;
import java.util.UUID;

import estetica.stelima.model.AnamneseQuestion;
import estetica.stelima.model.enums.TipoResposta;

public record AnamneseQuestionResponseDTO(
        UUID id,
        String texto,
        TipoResposta tipo,
        List<String> opcoes,
        int ordem,
        boolean ativa) {

    public static AnamneseQuestionResponseDTO fromEntity(AnamneseQuestion question) {
        if (question == null) {
            return null;
        }
        return new AnamneseQuestionResponseDTO(
                question.getId(),
                question.getTexto(),
                question.getTipo(),
                question.getOpcoesList(),
                question.getOrdem(),
                question.isAtiva());
    }
}
