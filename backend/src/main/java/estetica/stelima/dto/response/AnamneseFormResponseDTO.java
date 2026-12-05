package estetica.stelima.dto.response;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import estetica.stelima.model.AnamneseAnswer;
import estetica.stelima.model.AnamneseForm;
import estetica.stelima.model.AnamneseQuestion;
import estetica.stelima.model.enums.TipoResposta;

/**
 * Ficha de anamnese devolvida pela API. As respostas trazem o texto da
 * pergunta como estava no momento em que foram respondidas.
 */
public record AnamneseFormResponseDTO(
        UUID id,
        UUID clienteId,
        String observacoes,
        LocalDateTime criadoEm,
        LocalDateTime atualizadoEm,
        List<Answer> respostas) {

    public record Answer(
            UUID id,
            UUID perguntaId,
            String pergunta,
            TipoResposta tipo,
            List<String> opcoes,
            int ordem,
            String resposta) {

        public static Answer fromEntity(AnamneseAnswer answer) {
            return new Answer(
                    answer.getId(),
                    answer.getPerguntaId(),
                    answer.getPerguntaTexto(),
                    answer.getTipo(),
                    AnamneseQuestion.splitOptions(answer.getOpcoes()),
                    answer.getOrdem(),
                    answer.getResposta());
        }
    }

    public static AnamneseFormResponseDTO fromEntity(AnamneseForm form) {
        if (form == null) {
            return null;
        }
        return new AnamneseFormResponseDTO(
                form.getId(),
                form.getCliente() != null ? form.getCliente().getId() : null,
                form.getObservacoes(),
                form.getCriadoEm(),
                form.getAtualizadoEm(),
                form.getRespostas().stream().map(Answer::fromEntity).toList());
    }
}
