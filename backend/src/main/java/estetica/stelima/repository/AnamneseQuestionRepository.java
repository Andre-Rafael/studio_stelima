package estetica.stelima.repository;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import estetica.stelima.model.AnamneseQuestion;

public interface AnamneseQuestionRepository extends JpaRepository<AnamneseQuestion, UUID> {
    List<AnamneseQuestion> findAllByOrderByOrdemAsc();
}
