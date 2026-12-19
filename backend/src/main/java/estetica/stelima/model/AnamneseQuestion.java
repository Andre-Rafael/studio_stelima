package estetica.stelima.model;

import java.io.Serializable;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

import estetica.stelima.model.enums.TipoResposta;
import jakarta.persistence.*;

import org.hibernate.annotations.TenantId;

/**
 * Pergunta editavel da ficha de anamnese.
 *
 * As fichas ja preenchidas guardam uma copia do texto da pergunta
 * (ver {@link AnamneseAnswer}), entao editar ou desativar uma pergunta
 * nao altera fichas antigas.
 */
@Entity
@Table(name = "ANAMNESE_PERGUNTA")
public class AnamneseQuestion implements Serializable {

    /** Separador das opcoes de multipla escolha na coluna OPCOES. */
    public static final String OPTION_SEPARATOR = "\n";

    /** Usuario dono do registro: o Hibernate preenche ao salvar e filtra toda consulta por ele. */
    @TenantId
    @Column(name = "OWNER_ID", length = 36, updatable = false)
    private String ownerId;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "TEXTO", nullable = false, length = 500)
    private String texto;

    @Enumerated(EnumType.STRING)
    @Column(name = "TIPO", nullable = false)
    private TipoResposta tipo;

    /** Opcoes de multipla escolha, uma por linha. Vazio para os outros tipos. */
    @Column(name = "OPCOES", nullable = true, length = 2000)
    private String opcoes;

    @Column(name = "ORDEM", nullable = false)
    private int ordem;

    @Column(name = "ATIVA", nullable = false)
    private boolean ativa;

    @Column(name = "CREATE_AT", nullable = false)
    private LocalDateTime criadoEm;

    @Column(name = "UPDATE_AT", nullable = false)
    private LocalDateTime atualizadoEm;

    public AnamneseQuestion() {

    }

    public static String joinOptions(List<String> options) {
        if (options == null || options.isEmpty()) {
            return null;
        }
        return String.join(OPTION_SEPARATOR, options);
    }

    public static List<String> splitOptions(String options) {
        if (options == null || options.isBlank()) {
            return new ArrayList<>();
        }
        return new ArrayList<>(Arrays.asList(options.split(OPTION_SEPARATOR)));
    }

    public List<String> getOpcoesList() {
        return splitOptions(opcoes);
    }

    public void setOpcoesList(List<String> options) {
        this.opcoes = joinOptions(options);
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getTexto() {
        return texto;
    }

    public void setTexto(String texto) {
        this.texto = texto;
    }

    public TipoResposta getTipo() {
        return tipo;
    }

    public void setTipo(TipoResposta tipo) {
        this.tipo = tipo;
    }

    public String getOpcoes() {
        return opcoes;
    }

    public void setOpcoes(String opcoes) {
        this.opcoes = opcoes;
    }

    public int getOrdem() {
        return ordem;
    }

    public void setOrdem(int ordem) {
        this.ordem = ordem;
    }

    public boolean isAtiva() {
        return ativa;
    }

    public void setAtiva(boolean ativa) {
        this.ativa = ativa;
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
}
