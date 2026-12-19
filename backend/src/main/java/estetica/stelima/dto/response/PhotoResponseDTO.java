package estetica.stelima.dto.response;

import java.time.LocalDateTime;
import java.util.UUID;

import estetica.stelima.model.PhotosAppointment;
import estetica.stelima.model.enums.FotoTipo;

/**
 * Foto de um atendimento devolvida pela API. Nao expoe o agendamento nem o
 * caminho do arquivo: a imagem e servida por GET /agendamento/fotos/{id}/arquivo.
 */
public record PhotoResponseDTO(
        UUID id,
        FotoTipo tipo,
        String descricao,
        LocalDateTime createdAt) {

    public static PhotoResponseDTO fromEntity(PhotosAppointment photo) {
        if (photo == null) {
            return null;
        }
        return new PhotoResponseDTO(photo.getId(), photo.getTipo(), photo.getDescription(), photo.getCreatedAt());
    }
}
