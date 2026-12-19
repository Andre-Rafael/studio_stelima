package estetica.stelima.repository;

import java.util.Date;
import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import estetica.stelima.model.Appointment;

/**
 * AgendamentoRepository
 */
public interface AppointmentRepository extends JpaRepository<Appointment, UUID> {
    boolean existsByClienteId(UUID clienteId);

    /** Agendamentos do mesmo dia, para checar conflito de horario. */
    List<Appointment> findByDate(Date date);
}
