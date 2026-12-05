package estetica.stelima.dto.request;

import java.util.List;
import java.util.UUID;

/**
 * Dados aceitos ao criar/editar a ficha de anamnese de uma cliente.
 * Cada resposta referencia a pergunta pelo id; o texto da pergunta e
 * copiado pelo service no momento da resposta.
 */
public record AnamneseFormRequestDTO(
        String observacoes,
        List<Answer> respostas) {

    public record Answer(UUID perguntaId, String resposta) {
    }
}
