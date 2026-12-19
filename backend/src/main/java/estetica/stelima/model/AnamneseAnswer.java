package estetica.stelima.model;

import java.io.Serializable;
import java.util.UUID;

import estetica.stelima.model.enums.TipoResposta;
import jakarta.persistence.*;

import org.hibernate.annotations.TenantId;

/**
 * Resposta de uma pergunta dentro de uma ficha de anamnese.
 *
 * Guarda uma copia (snapshot) do texto, tipo, opcoes e ordem da pergunta
 * no momento da resposta. PERGUNTA_ID e apenas uma referencia (sem FK) para
 * a pergunta original, que pode ser editada ou desativada depois.
 */
@Entity
@Table(name = "ANAMNESE_RESPOSTA")
public class AnamneseAnswer implements Serializable {

    /** Usuario dono do registro: o Hibernate preenche ao salvar e filtra toda consulta por ele. */
    @TenantId
    @Column(name = "OWNER_ID", length = 36, updatable = false)
    private String ownerId;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne
    @JoinColumn(name = "FICHA_ID", nullable = false)
    private AnamneseForm ficha;

    @Column(name = "PERGUNTA_ID", nullable = true)
    private UUID perguntaId;

    @Column(name = "PERGUNTA_TEXTO", nullable = false, length = 500)
    private String perguntaTexto;

    @Enumerated(EnumType.STRING)
    @Column(name = "TIPO", nullable = false)
    private TipoResposta tipo;

    @Column(name = "OPCOES", nullable = true, length = 2000)
    private String opcoes;

    @Column(name = "ORDEM", nullable = false)
    private int ordem;

    @Column(name = "RESPOSTA", nullable = true, length = 4000)
    private String resposta;

    public AnamneseAnswer() {

    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public AnamneseForm getFicha() {
        return ficha;
    }

    public void setFicha(AnamneseForm ficha) {
        this.ficha = ficha;
    }

    public UUID getPerguntaId() {
        return perguntaId;
    }

    public void setPerguntaId(UUID perguntaId) {
        this.perguntaId = perguntaId;
    }

    public String getPerguntaTexto() {
        return perguntaTexto;
    }

    public void setPerguntaTexto(String perguntaTexto) {
        this.perguntaTexto = perguntaTexto;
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

    public String getResposta() {
        return resposta;
    }

    public void setResposta(String resposta) {
        this.resposta = resposta;
    }
}
