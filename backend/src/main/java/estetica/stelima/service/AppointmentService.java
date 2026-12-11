package estetica.stelima.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import estetica.stelima.model.Appointment;
import estetica.stelima.model.Client;
import estetica.stelima.model.Offering;
import estetica.stelima.model.Professional;
import estetica.stelima.model.enums.ScheduleStatus;
import estetica.stelima.model.enums.TipoDesconto;
import estetica.stelima.repository.AppointmentRepository;

@Service
public class AppointmentService {

    /** Percentual fixo do sinal sobre o total dos servicos do agendamento. */
    public static final BigDecimal SINAL_PERCENTUAL = new BigDecimal("0.30");

    @Autowired
    AppointmentRepository appointmentRepository;

    @Autowired
    ClientService clientService;

    @Autowired
    OfferingService offeringService;

    @Autowired
    ProfessionalService professionalService;

    private Boolean checkExistDependencies(Appointment agendamento) {
        Client clientFound = clientService.getClientById(agendamento.getCliente().getId());
        Professional professionalFound = professionalService.getProfessionalById(agendamento.getProfissional().getId());
        return clientFound != null && professionalFound != null;
    }

    /**
     * Valida e carrega os servicos do agendamento: exige ao menos um,
     * remove ids repetidos e garante que todos existem.
     */
    private List<Offering> resolveOfferings(List<Offering> offerings) {
        if (offerings == null || offerings.isEmpty()) {
            throw new RuntimeException("O agendamento precisa ter ao menos um servico.");
        }
        Set<UUID> ids = new LinkedHashSet<>();
        for (Offering offering : offerings) {
            if (offering == null || offering.getId() == null) {
                throw new RuntimeException("Servico sem id informado no agendamento.");
            }
            ids.add(offering.getId());
        }
        List<Offering> resolved = new ArrayList<>();
        for (UUID id : ids) {
            Offering found = offeringService.getOfferingById(id);
            if (found == null) {
                throw new RuntimeException("Servico not found with id: " + id);
            }
            resolved.add(found);
        }
        return resolved;
    }

    /** Sinal = percentual fixo sobre o total ja com desconto. */
    static double calcularSinal(Appointment appointment) {
        return AppointmentPricing.total(appointment)
                .multiply(SINAL_PERCENTUAL)
                .setScale(2, RoundingMode.HALF_UP)
                .doubleValue();
    }

    /**
     * Valida e normaliza o desconto pedido e o grava em {@code target}.
     * Desconto vazio ou zero e removido; percentual vai de 0 a 100 e valor
     * fixo nao pode passar do subtotal dos servicos.
     */
    private void aplicarDesconto(Appointment target, TipoDesconto tipo, Double valor) {
        if (tipo == null || valor == null || valor == 0) {
            target.setDescontoTipo(null);
            target.setDescontoValor(null);
            return;
        }
        if (valor < 0) {
            throw new RuntimeException("O desconto nao pode ser negativo.");
        }
        if (tipo == TipoDesconto.PERCENTUAL && valor > 100) {
            throw new RuntimeException("O desconto percentual deve ser de no maximo 100%.");
        }
        if (tipo == TipoDesconto.VALOR
                && BigDecimal.valueOf(valor).compareTo(AppointmentPricing.subtotal(target.getOfferings())) > 0) {
            throw new RuntimeException("O desconto nao pode ser maior que o valor dos servicos.");
        }
        target.setDescontoTipo(tipo);
        target.setDescontoValor(BigDecimal.valueOf(valor).setScale(2, RoundingMode.HALF_UP).doubleValue());
    }

    /**
     * Aplica o sinal pedido em {@code requested} ao agendamento {@code target}
     * (que ja tem os servicos resolvidos). Enquanto o sinal nao foi pago, o
     * valor acompanha os servicos; depois de pago, o valor e a data ficam
     * congelados, para que mudar precos ou servicos nao altere o que a cliente
     * de fato pagou.
     */
    private void aplicarSinal(Appointment target, Appointment requested) {
        if (!requested.isSinalExigido()) {
            target.setSinalExigido(false);
            target.setSinalValor(null);
            target.setSinalPago(false);
            target.setSinalPagoEm(null);
            return;
        }
        boolean jaPago = target.isSinalExigido() && target.isSinalPago() && target.getSinalPagoEm() != null;
        target.setSinalExigido(true);
        if (requested.isSinalPago()) {
            if (!jaPago) {
                target.setSinalValor(calcularSinal(target));
                target.setSinalPagoEm(LocalDateTime.now().truncatedTo(ChronoUnit.SECONDS));
            }
            target.setSinalPago(true);
        } else {
            target.setSinalValor(calcularSinal(target));
            target.setSinalPago(false);
            target.setSinalPagoEm(null);
        }
    }

    public void createAppointment(Appointment appointment) {
        if (!checkExistDependencies(appointment)) {
            throw new RuntimeException("Client or professional not found with id: " + appointment.getCliente().getId());
        }
        appointment.setOfferings(resolveOfferings(appointment.getOfferings()));
        aplicarDesconto(appointment, appointment.getDescontoTipo(), appointment.getDescontoValor());
        // Novo agendamento: o pedido e o proprio alvo (ainda sem data de pagamento).
        appointment.setSinalPagoEm(null);
        aplicarSinal(appointment, appointment);
        appointment.setCriadoEm(LocalDateTime.now());
        appointment.setAtualizadoEm(LocalDateTime.now());
        appointmentRepository.save(appointment);
    }

    public Appointment updateAgendamento(Appointment appointment) {
        Appointment agendamentoFound = appointmentRepository.findById(appointment.getId()).orElse(null);
        if (agendamentoFound != null) {
            agendamentoFound.setDate(appointment.getDate());
            agendamentoFound.setHoraInicio(appointment.getHoraInicio());
            agendamentoFound.setHoraFim(appointment.getHoraFim());
            agendamentoFound.setStatus(appointment.getStatus());
            agendamentoFound.setObs(appointment.getObs());
            agendamentoFound.setSalaId(appointment.getSalaId());
            agendamentoFound.setCliente(appointment.getCliente());
            agendamentoFound.setProfissional(appointment.getProfissional());
            agendamentoFound.setOfferings(resolveOfferings(appointment.getOfferings()));
            aplicarDesconto(agendamentoFound, appointment.getDescontoTipo(), appointment.getDescontoValor());
            aplicarSinal(agendamentoFound, appointment);
            agendamentoFound.setAtualizadoEm(LocalDateTime.now());

            return appointmentRepository.save(agendamentoFound);
        } else {
            throw new RuntimeException("Agendamento not found with id: " + appointment.getId());
        }

    }

    public void deleteAgendamento(UUID id) {
        Appointment agendamentoFound = appointmentRepository.findById(id).orElse(null);
        if (agendamentoFound != null) {
            agendamentoFound.setStatus(ScheduleStatus.CANCELADO);
            appointmentRepository.save(agendamentoFound);
        } else {
            throw new RuntimeException("Agendamento not found with id: " + id);
        }
    }

    public Appointment getAgendamentoById(UUID id) {
        return appointmentRepository.findById(id)
        .orElseThrow(() -> new RuntimeException(
            "Agendamento not found with id: " + id
        )); 
    }

    public List<Appointment> getAllAgendamentos() {
        return appointmentRepository.findAll();
    }
}
