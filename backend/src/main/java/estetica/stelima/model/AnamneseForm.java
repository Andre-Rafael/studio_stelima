package estetica.stelima.model;

import java.io.Serializable;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import jakarta.persistence.*;

import org.hibernate.annotations.TenantId;

/**
 * Ficha de anamnese preenchida para uma cliente.
 * Uma cliente pode ter varias fichas (historico); cada ficha guarda as
 * respostas com uma copia do texto das perguntas no momento da resposta.
 */
@Entity
@Table(name = "ANAMNESE_FICHA")
public class AnamneseForm implements Serializable {

    /** Usuario dono do registro: o Hibernate preenche ao salvar e filtra toda consulta por ele. */
    @TenantId
    @Column(name = "OWNER_ID", length = 36, updatable = false)
    private String ownerId;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne
    @JoinColumn(name = "CLIENT_ID", nullable = false)
    private Client cliente;

    @Column(name = "OBSERVACOES", nullable = true, length = 4000)
    private String observacoes;

    @Column(name = "CREATE_AT", nullable = false)
    private LocalDateTime criadoEm;

    @Column(name = "UPDATE_AT", nullable = false)
    private LocalDateTime atualizadoEm;

    @OneToMany(mappedBy = "ficha", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @OrderBy("ordem ASC")
    private List<AnamneseAnswer> respostas = new ArrayList<>();

    public AnamneseForm() {

    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public Client getCliente() {
        return cliente;
    }

    public void setCliente(Client cliente) {
        this.cliente = cliente;
    }

    public String getObservacoes() {
        return observacoes;
    }

    public void setObservacoes(String observacoes) {
        this.observacoes = observacoes;
    }

    public LocalDateTime getCriadoEm() {
        return criadoEm;
    }

    public void setCriadoEm(LocalDateTime criadoEm) {
        this.criadoEm = criadoEm;
    }

    public LocalDateTime getAtualizadoEm() {
        return atualizadoEm;
    }

    public void setAtualizadoEm(LocalDateTime atualizadoEm) {
        this.atualizadoEm = atualizadoEm;
    }

    public List<AnamneseAnswer> getRespostas() {
        return respostas;
    }

    public void setRespostas(List<AnamneseAnswer> respostas) {
        this.respostas = respostas;
    }
}
