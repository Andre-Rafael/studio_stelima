package estetica.stelima.model;

import java.time.LocalDateTime;
import java.util.UUID;

import jakarta.persistence.*;

/**
 * Usuario do painel. Nao tem @TenantId: cada usuario e o "dono" (tenant)
 * dos proprios clientes, agenda, servicos etc.
 */
@Entity
@Table(name = "USUARIO")
public class AppUser {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    /** Sempre em minusculas; e o que se digita no login. */
    @Column(name = "USERNAME", nullable = false, unique = true, length = 40)
    private String username;

    @Column(name = "NOME", nullable = false, length = 100)
    private String nome;

    /** Hash BCrypt da senha (nunca a senha em texto). */
    @Column(name = "SENHA_HASH", nullable = false, length = 100)
    private String senhaHash;

    @Column(name = "CRIADO_EM", nullable = false)
    private LocalDateTime criadoEm;

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }

    public String getNome() { return nome; }
    public void setNome(String nome) { this.nome = nome; }

    public String getSenhaHash() { return senhaHash; }
    public void setSenhaHash(String senhaHash) { this.senhaHash = senhaHash; }

    public LocalDateTime getCriadoEm() { return criadoEm; }
    public void setCriadoEm(LocalDateTime criadoEm) { this.criadoEm = criadoEm; }
}
