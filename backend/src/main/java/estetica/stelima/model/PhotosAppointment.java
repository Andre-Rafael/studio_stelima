package estetica.stelima.model;

import java.time.LocalDateTime;
import java.util.UUID;

import estetica.stelima.model.enums.FotoTipo;
import jakarta.persistence.*;

import org.hibernate.annotations.TenantId;

@Entity
@Table(name = "PHOTOS_APPOINTMENT")
public class PhotosAppointment {
    
    /** Usuario dono do registro: o Hibernate preenche ao salvar e filtra toda consulta por ele. */
    @TenantId
    @Column(name = "OWNER_ID", length = 36, updatable = false)
    private String ownerId;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    /** Nome do arquivo dentro da pasta de uploads (nao e uma URL publica). */
    @Column(name = "PHOTO_URL", nullable = false)
    private String photoUrl;

    @Column(name = "DESCRIPTION")
    private String description;

    /** Antes ou depois do procedimento (nulo em fotos antigas). */
    @Enumerated(EnumType.STRING)
    @Column(name = "TIPO")
    private FotoTipo tipo;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @ManyToOne
    @JoinColumn(name = "APPOINTMENT_ID")
    private Appointment appointment;

    public PhotosAppointment() {

    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getPhotoUrl() {
        return photoUrl;
    }

    public void setPhotoUrl(String photoUrl) {
        this.photoUrl = photoUrl;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public FotoTipo getTipo() {
        return tipo;
    }

    public void setTipo(FotoTipo tipo) {
        this.tipo = tipo;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public Appointment getAppointment() {
        return appointment;
    }

    public void setAppointment(Appointment appointment) {
        this.appointment = appointment;
    }
    
}
