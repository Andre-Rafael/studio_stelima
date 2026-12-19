package estetica.stelima.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import estetica.stelima.model.Appointment;
import estetica.stelima.model.Offering;
import estetica.stelima.model.enums.FormaPagamento;
import estetica.stelima.model.enums.ScheduleStatus;
import estetica.stelima.model.enums.TipoDesconto;
import estetica.stelima.repository.AppointmentRepository;

@Service
public class AppointmentService {

    private static final Logger log = LoggerFactory.getLogger(AppointmentService.class);

    /** Percentual fixo do sinal sobre o total dos servicos do agendamento. */
    public static final BigDecimal SINAL_PERCENTUAL = new BigDecimal("0.30");

    private static final DateTimeFormatter HORA = DateTimeFormatter.ofPattern("HH:mm");

    @Autowired
    AppointmentRepository appointmentRepository;

    @Autowired
    ClientService clientService;

    @Autowired
    OfferingService offeringService;

    @Autowired
    ProfessionalService professionalService;

    /**
     * Troca o cliente e a profissional que vieram no JSON (so com o id) pelos
     * registros do banco. A busca ja e filtrada pelo usuario logado, entao
     * ninguem consegue ligar um agendamento ao cliente de outro usuario.
     */
    private void resolveDependencies(Appointment target, Appointment source) {
        if (source.getCliente() == null || source.getCliente().getId() == null
                || source.getProfissional() == null || source.getProfissional().getId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe o cliente e a profissional.");
        }
        target.setCliente(clientService.getClientById(source.getCliente().getId()));
        target.setProfissional(professionalService.getProfessionalById(source.getProfissional().getId()));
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

    /**
     * Recusa horario invertido e, para agendamentos em aberto, sobreposicao com
     * outro agendamento nao cancelado da mesma profissional ou da mesma sala.
     * Concluidos e cancelados nao sao checados: sao historico.
     */
    private void validarHorario(Appointment a) {
        if (a.getHoraInicio() == null || a.getHoraFim() == null || !a.getHoraFim().isAfter(a.getHoraInicio())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "O horario de termino deve ser depois do inicio.");
        }
        if (a.getStatus() != null && a.getStatus() != ScheduleStatus.AGENDADO) {
            return;
        }
        UUID profissionalId = a.getProfissional() != null ? a.getProfissional().getId() : null;
        for (Appointment other : appointmentRepository.findByDate(a.getDate())) {
            if (Objects.equals(other.getId(), a.getId()) || other.getStatus() == ScheduleStatus.CANCELADO) {
                continue;
            }
            boolean sobrepoe = a.getHoraInicio().isBefore(other.getHoraFim())
                    && other.getHoraInicio().isBefore(a.getHoraFim());
            if (!sobrepoe) {
                continue;
            }
            String horario = "das " + HORA.format(other.getHoraInicio()) + " as " + HORA.format(other.getHoraFim());
            String comCliente = other.getCliente() != null ? " com " + other.getCliente().getName() : "";
            if (profissionalId != null && other.getProfissional() != null
                    && profissionalId.equals(other.getProfissional().getId())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Horario ocupado: " + other.getProfissional().getName() + " ja tem atendimento "
                                + horario + comCliente + " neste dia.");
            }
            if (a.getSalaId() != null && a.getSalaId().equals(other.getSalaId())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Sala ocupada " + horario + comCliente + " neste dia.");
            }
        }
    }

    /** Forma de pagamento so vale para atendimento concluido. */
    private void aplicarFormaPagamento(Appointment a, FormaPagamento forma) {
        a.setFormaPagamento(a.getStatus() == ScheduleStatus.CONCLUIDO ? forma : null);
    }

    public void createAppointment(Appointment appointment) {
        resolveDependencies(appointment, appointment);
        validarHorario(appointment);
        aplicarFormaPagamento(appointment, appointment.getFormaPagamento());
        appointment.setOfferings(resolveOfferings(appointment.getOfferings()));
        aplicarDesconto(appointment, appointment.getDescontoTipo(), appointment.getDescontoValor());
        // Novo agendamento: o pedido e o proprio alvo (ainda sem data de pagamento).
        appointment.setSinalPagoEm(null);
        aplicarSinal(appointment, appointment);
        appointment.setCriadoEm(LocalDateTime.now());
        appointment.setAtualizadoEm(LocalDateTime.now());
        appointmentRepository.save(appointment);
        log.info("Agendamento criado: {} ({} {})", appointment.getId(), appointment.getDate(), appointment.getHoraInicio());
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
            resolveDependencies(agendamentoFound, appointment);
            validarHorario(agendamentoFound);
            agendamentoFound.setOfferings(resolveOfferings(appointment.getOfferings()));
            aplicarDesconto(agendamentoFound, appointment.getDescontoTipo(), appointment.getDescontoValor());
            aplicarSinal(agendamentoFound, appointment);
            aplicarFormaPagamento(agendamentoFound, appointment.getFormaPagamento());
            agendamentoFound.setAtualizadoEm(LocalDateTime.now());
            log.info("Agendamento atualizado: {} (status {})", agendamentoFound.getId(), agendamentoFound.getStatus());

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
            log.info("Agendamento cancelado: {}", id);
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
