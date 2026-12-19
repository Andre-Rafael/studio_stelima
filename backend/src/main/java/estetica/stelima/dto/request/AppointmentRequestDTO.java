package estetica.stelima.dto.request;

import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.UUID;

import estetica.stelima.model.Appointment;
import estetica.stelima.model.Client;
import estetica.stelima.model.Offering;
import estetica.stelima.model.Professional;
import estetica.stelima.model.enums.FormaPagamento;
import estetica.stelima.model.enums.ScheduleStatus;
import estetica.stelima.model.enums.TipoDesconto;

public record AppointmentRequestDTO(
    Date date,
    LocalTime horaInicio,
    LocalTime horaFim,
    ScheduleStatus status,
    String obs,
    UUID salaId,
    Client cliente,
    Professional profissional,
    List<Offering> offerings,
    TipoDesconto descontoTipo,
    Double descontoValor,
    Boolean sinalExigido,
    Boolean sinalPago,
    FormaPagamento formaPagamento
) {

    public Appointment toEntity() {
        Appointment agendamento = new Appointment();
        applyTo(agendamento);
        return agendamento;
    }

    public void applyTo(Appointment agendamento) {
        agendamento.setDate(date);
        agendamento.setHoraInicio(horaInicio);
        agendamento.setHoraFim(horaFim);
        agendamento.setStatus(status);
        agendamento.setObs(obs);
        agendamento.setSalaId(salaId);
        agendamento.setCliente(cliente);
        agendamento.setProfissional(profissional);
        agendamento.setOfferings(offerings == null ? new ArrayList<>() : new ArrayList<>(offerings));
        agendamento.setDescontoTipo(descontoTipo);
        agendamento.setDescontoValor(descontoValor);
        agendamento.setSinalExigido(Boolean.TRUE.equals(sinalExigido));
        agendamento.setSinalPago(Boolean.TRUE.equals(sinalPago));
        agendamento.setFormaPagamento(formaPagamento);
    }
    
}
