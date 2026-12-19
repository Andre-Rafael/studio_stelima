package estetica.stelima.security;

import java.io.Serial;
import java.util.Collection;
import java.util.List;
import java.util.UUID;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;

import estetica.stelima.model.AppUser;

/** Usuario logado, guardado na sessao pelo Spring Security. */
public record CurrentUser(UUID id, String username, String nome, String senhaHash) implements UserDetails {

    @Serial
    private static final long serialVersionUID = 1L;

    public static CurrentUser of(AppUser user) {
        return new CurrentUser(user.getId(), user.getUsername(), user.getNome(), user.getSenhaHash());
    }

    /** Usuario da requisicao atual, ou null fora de uma requisicao autenticada. */
    public static CurrentUser get() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth != null && auth.getPrincipal() instanceof CurrentUser user ? user : null;
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_USER"));
    }

    @Override
    public String getPassword() {
        return senhaHash;
    }

    @Override
    public String getUsername() {
        return username;
    }

    /** Nao expor o hash ao serializar em logs. */
    @Override
    public String toString() {
        return "CurrentUser[" + username + "]";
    }
}
