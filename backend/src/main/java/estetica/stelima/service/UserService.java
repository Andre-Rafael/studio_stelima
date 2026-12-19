package estetica.stelima.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import estetica.stelima.model.AppUser;
import estetica.stelima.repository.AppUserRepository;
import estetica.stelima.security.CurrentUser;

/** Cadastro de usuarios e carga do usuario no login. */
@Service
public class UserService implements UserDetailsService {

    public static final int MIN_PASSWORD = 6;
    private static final String USERNAME_PATTERN = "[a-z0-9._-]{3,40}";

    private static final Logger log = LoggerFactory.getLogger(UserService.class);

    private final AppUserRepository repository;
    private final PasswordEncoder encoder;

    public UserService(AppUserRepository repository, PasswordEncoder encoder) {
        this.repository = repository;
        this.encoder = encoder;
    }

    public static String normalizeUsername(String username) {
        return username == null ? "" : username.trim().toLowerCase(Locale.ROOT);
    }

    @Override
    @Transactional(readOnly = true)
    public UserDetails loadUserByUsername(String username) {
        return repository.findByUsername(normalizeUsername(username))
                .map(CurrentUser::of)
                .orElseThrow(() -> new UsernameNotFoundException("Usuario nao encontrado"));
    }

    @Transactional(readOnly = true)
    public List<AppUser> list() {
        return repository.findAllByOrderByNomeAsc();
    }

    @Transactional
    public AppUser create(String username, String nome, String senha) {
        String login = normalizeUsername(username);
        if (!login.matches(USERNAME_PATTERN)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "O usuario deve ter de 3 a 40 caracteres: letras minusculas, numeros, ponto, hifen ou sublinhado.");
        }
        if (nome == null || nome.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe o nome.");
        }
        validatePassword(senha);
        if (repository.existsByUsername(login)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ja existe um usuario \"" + login + "\".");
        }
        AppUser user = new AppUser();
        user.setUsername(login);
        user.setNome(nome.trim());
        user.setSenhaHash(encoder.encode(senha));
        user.setCriadoEm(LocalDateTime.now());
        AppUser saved = repository.save(user);
        CurrentUser by = CurrentUser.get();
        log.info("Usuario '{}' criado{}.", saved.getUsername(), by != null ? " por '" + by.username() + "'" : "");
        return saved;
    }

    @Transactional
    public void changePassword(UUID userId, String senhaAtual, String novaSenha) {
        AppUser user = repository.findById(userId).orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Usuario nao encontrado."));
        if (senhaAtual == null || !encoder.matches(senhaAtual, user.getSenhaHash())) {
            log.warn("Troca de senha recusada para '{}': senha atual incorreta.", user.getUsername());
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A senha atual esta incorreta.");
        }
        validatePassword(novaSenha);
        user.setSenhaHash(encoder.encode(novaSenha));
        repository.save(user);
        log.info("Senha de '{}' alterada.", user.getUsername());
    }

    private static void validatePassword(String senha) {
        if (senha == null || senha.length() < MIN_PASSWORD) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "A senha precisa ter pelo menos " + MIN_PASSWORD + " caracteres.");
        }
    }
}
