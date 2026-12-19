package estetica.stelima.dto.response;

import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.Date;
import java.util.List;
import java.util.UUID;

import com.fasterxml.jackson.annotation.JsonFormat;

import estetica.stelima.dto.summary.ClientSummaryDTO;
import estetica.stelima.dto.summary.ProfessionalSummaryDTO;
import estetica.stelima.model.Appointment;
import estetica.stelima.model.enums.FormaPagamento;
import estetica.stelima.model.enums.ScheduleStatus;
import estetica.stelima.model.enums.TipoDesconto;
import estetica.stelima.service.AppointmentPricing;

/**
 * Representacao de um agendamento devolvida pela API.
 */
public record AppointmentResponseDTO(
        UUID id,
        @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd") Date date,
        @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "HH:mm") LocalTime horaInicio,
        @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "HH:mm") LocalTime horaFim,
        ScheduleStatus status,
        String obs,
        UUID salaId,
        ClientSummaryDTO cliente,
        ProfessionalSummaryDTO profissional,
        List<OfferingResponseDTO> servicos,
        TipoDesconto descontoTipo,
        Double descontoValor,
        /** Soma dos precos dos servicos. */
        double subtotal,
        /** Desconto em reais. */
        double valorDesconto,
        /** Subtotal menos desconto. */
        double valorTotal,
        boolean sinalExigido,
        Double sinalValor,
        boolean sinalPago,
        LocalDateTime sinalPagoEm,
        FormaPagamento formaPagamento,
        LocalDateTime criadoEm,
        LocalDateTime atualizadoEm) {

    public static AppointmentResponseDTO fromEntity(Appointment agendamento) {
        if (agendamento == null) {
            return null;
        }
        return new AppointmentResponseDTO(
                agendamento.getId(),
                agendamento.getDate(),
                agendamento.getHoraInicio(),
                agendamento.getHoraFim(),
                agendamento.getStatus(),
                agendamento.getObs(),
                agendamento.getSalaId(),
                ClientSummaryDTO.fromEntity(agendamento.getCliente()),
                ProfessionalSummaryDTO.fromEntity(agendamento.getProfissional()),
                agendamento.getOfferings() == null ? List.of()
                        : agendamento.getOfferings().stream().map(OfferingResponseDTO::fromEntity).toList(),
                agendamento.getDescontoTipo(),
                agendamento.getDescontoValor(),
                AppointmentPricing.subtotal(agendamento).doubleValue(),
                AppointmentPricing.desconto(agendamento).doubleValue(),
                AppointmentPricing.total(agendamento).doubleValue(),
                agendamento.isSinalExigido(),
                agendamento.getSinalValor(),
                agendamento.isSinalPago(),
                agendamento.getSinalPagoEm(),
                agendamento.getFormaPagamento(),
                agendamento.getCriadoEm(),
                agendamento.getAtualizadoEm());
    }
}
