package estetica.stelima.repository;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import estetica.stelima.model.AnamneseForm;

public interface AnamneseFormRepository extends JpaRepository<AnamneseForm, UUID> {
    List<AnamneseForm> findByClienteIdOrderByCriadoEmDesc(UUID clienteId);
}
