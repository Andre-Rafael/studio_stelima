package estetica.stelima.model;

import java.io.Serializable;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.UUID;

import com.fasterxml.jackson.annotation.JsonFormat;

import estetica.stelima.model.enums.ScheduleStatus;
import estetica.stelima.model.enums.FormaPagamento;
import estetica.stelima.model.enums.TipoDesconto;
import jakarta.persistence.*;

import org.hibernate.annotations.TenantId;

@Entity
@Table(name = "APPOINTMENT")
public class Appointment implements Serializable {

    /** Usuario dono do registro: o Hibernate preenche ao salvar e filtra toda consulta por ele. */
    @TenantId
    @Column(name = "OWNER_ID", length = 36, updatable = false)
    private String ownerId;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "DATE", nullable = false)
    @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd")
    private Date date;

    @Column(name = "HORA_INICIO", nullable = false)
    private LocalTime horaInicio;

    @Column(name = "HORA_FIM", nullable = false)
    private LocalTime horaFim;

    @Column(name = "STATUS", nullable = false)
    private ScheduleStatus status;

    @Column(name = "OBSERVATION", nullable = false)
    private String obs;

    @Column(name = "ROOM_ID", nullable = false)
    private UUID salaId;

    @ManyToOne
    @JoinColumn(name = "CLIENT_ID", nullable = false)
    private Client cliente;

    @ManyToOne
    @JoinColumn(name = "PROFISSIONAL_ID", nullable = false)
    private Professional profissional;

    @Column(name = "CREATE_AT", nullable = false)
    private LocalDateTime criadoEm;

    @Column(name = "UPDATED_AT", nullable = false)
    private LocalDateTime atualizadoEm;

    @ManyToMany(fetch = FetchType.EAGER)
    @JoinTable(
        name = "APPOINTMENT_SERVICO",
        joinColumns = @JoinColumn(name = "APPOINTMENT_ID", nullable = false),
        inverseJoinColumns = @JoinColumn(name = "SERVICO_ID", nullable = false)
    )
    private List<Offering> offerings = new ArrayList<>();

    /**
     * Sinal: pagamento antecipado (percentual fixo do total dos servicos) para
     * confirmar o horario. Colunas anulaveis para que o ddl-auto=update consiga
     * adiciona-las em bancos SQLite existentes; null equivale a false.
     */
    /** Desconto opcional sobre o subtotal dos servicos. */
    @Enumerated(EnumType.STRING)
    @Column(name = "DESCONTO_TIPO")
    private TipoDesconto descontoTipo;

    @Column(name = "DESCONTO_VALOR")
    private Double descontoValor;

    @Column(name = "SINAL_EXIGIDO")
    private Boolean sinalExigido;

    @Column(name = "SINAL_VALOR")
    private Double sinalValor;

    @Column(name = "SINAL_PAGO")
    private Boolean sinalPago;

    @Column(name = "SINAL_PAGO_EM")
    private LocalDateTime sinalPagoEm;

    /** Forma de pagamento, informada ao concluir o atendimento. */
    @Enumerated(EnumType.STRING)
    @Column(name = "FORMA_PAGAMENTO")
    private FormaPagamento formaPagamento;

    public Appointment(){

    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public Date getDate() {
        return date;
    }

    public void setDate(Date date) {
        this.date = date;
    }

    public LocalTime getHoraInicio() {
        return horaInicio;
    }

    public void setHoraInicio(LocalTime horaInicio) {
        this.horaInicio = horaInicio;
    }

    public LocalTime getHoraFim() {
        return horaFim;
    }

    public void setHoraFim(LocalTime horaFim) {
        this.horaFim = horaFim;
    }

    public ScheduleStatus getStatus() {
        return status;
    }

    public void setStatus(ScheduleStatus status) {
        this.status = status;
    }

    public String getObs() {
        return obs;
    }

    public void setObs(String obs) {
        this.obs = obs;
    }

    public UUID getSalaId() {
        return salaId;
    }

    public void setSalaId(UUID salaId) {
        this.salaId = salaId;
    }

    public Client getCliente() {
        return cliente;
    }

    public void setCliente(Client cliente) {
        this.cliente = cliente;
    }

    public Professional getProfissional() {
        return profissional;
    }

    public void setProfissional(Professional profissional) {
        this.profissional = profissional;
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

    public List<Offering> getOfferings() {
        return offerings;
    }

    public void setOfferings(List<Offering> servicos) {
        this.offerings = servicos;
    }

    public TipoDesconto getDescontoTipo() {
        return descontoTipo;
    }

    public void setDescontoTipo(TipoDesconto descontoTipo) {
        this.descontoTipo = descontoTipo;
    }

    public Double getDescontoValor() {
        return descontoValor;
    }

    public void setDescontoValor(Double descontoValor) {
        this.descontoValor = descontoValor;
    }

    public boolean isSinalExigido() {
        return Boolean.TRUE.equals(sinalExigido);
    }

    public void setSinalExigido(Boolean sinalExigido) {
        this.sinalExigido = sinalExigido;
    }

    public Double getSinalValor() {
        return sinalValor;
    }

    public void setSinalValor(Double sinalValor) {
        this.sinalValor = sinalValor;
    }

    public boolean isSinalPago() {
        return Boolean.TRUE.equals(sinalPago);
    }

    public void setSinalPago(Boolean sinalPago) {
        this.sinalPago = sinalPago;
    }

    public LocalDateTime getSinalPagoEm() {
        return sinalPagoEm;
    }

    public void setSinalPagoEm(LocalDateTime sinalPagoEm) {
        this.sinalPagoEm = sinalPagoEm;
    }

    public FormaPagamento getFormaPagamento() {
        return formaPagamento;
    }

    public void setFormaPagamento(FormaPagamento formaPagamento) {
        this.formaPagamento = formaPagamento;
    }

    @Override
    public int hashCode() {
        final int prime = 31;
        int result = 1;
        result = prime * result + ((id == null) ? 0 : id.hashCode());
        result = prime * result + ((date == null) ? 0 : date.hashCode());
        result = prime * result + ((horaInicio == null) ? 0 : horaInicio.hashCode());
        result = prime * result + ((horaFim == null) ? 0 : horaFim.hashCode());
        result = prime * result + ((status == null) ? 0 : status.hashCode());
        result = prime * result + ((obs == null) ? 0 : obs.hashCode());
        result = prime * result + ((salaId == null) ? 0 : salaId.hashCode());
        result = prime * result + ((cliente == null) ? 0 : cliente.hashCode());
        result = prime * result + ((profissional == null) ? 0 : profissional.hashCode());
        result = prime * result + ((criadoEm == null) ? 0 : criadoEm.hashCode());
        result = prime * result + ((atualizadoEm == null) ? 0 : atualizadoEm.hashCode());
        return result;
    }

    @Override
    public boolean equals(Object obj) {
        if (this == obj)
            return true;
        if (obj == null)
            return false;
        if (getClass() != obj.getClass())
            return false;
        Appointment other = (Appointment) obj;
        if (id == null) {
            if (other.id != null)
                return false;
        } else if (!id.equals(other.id))
            return false;
        if (date == null) {
            if (other.date != null)
                return false;
        } else if (!date.equals(other.date))
            return false;
        if (horaInicio == null) {
            if (other.horaInicio != null)
                return false;
        } else if (!horaInicio.equals(other.horaInicio))
            return false;
        if (horaFim == null) {
            if (other.horaFim != null)
                return false;
        } else if (!horaFim.equals(other.horaFim))
            return false;
        if (status != other.status)
            return false;
        if (obs == null) {
            if (other.obs != null)
                return false;
        } else if (!obs.equals(other.obs))
            return false;
        if (salaId == null) {
            if (other.salaId != null)
                return false;
        } else if (!salaId.equals(other.salaId))
            return false;
        if (cliente == null) {
            if (other.cliente != null)
                return false;
        } else if (!cliente.equals(other.cliente))
            return false;
        if (profissional == null) {
            if (other.profissional != null)
                return false;
        } else if (!profissional.equals(other.profissional))
            return false;
        if (criadoEm == null) {
            if (other.criadoEm != null)
                return false;
        } else if (!criadoEm.equals(other.criadoEm))
            return false;
        if (atualizadoEm == null) {
            if (other.atualizadoEm != null)
                return false;
        } else if (!atualizadoEm.equals(other.atualizadoEm))
            return false;
        return true;
    }
}
