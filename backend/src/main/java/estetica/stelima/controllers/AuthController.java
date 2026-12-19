package estetica.stelima.controllers;

import java.util.Map;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.rememberme.TokenBasedRememberMeServices;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import estetica.stelima.security.CurrentUser;
import estetica.stelima.service.LoginThrottle;
import estetica.stelima.service.UserService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;

/** Entrar e consultar a sessão. Sair é POST /auth/logout (tratado pelo Spring Security). */
@RestController
@RequestMapping("/auth")
public class AuthController {

    public record LoginRequest(@NotBlank String username, @NotBlank String password, Boolean remember) {}

    public record UserResponse(UUID id, String username, String nome) {
        static UserResponse of(CurrentUser user) {
            return new UserResponse(user.id(), user.username(), user.nome());
        }
    }

    private static final Logger log = LoggerFactory.getLogger(AuthController.class);

    private final AuthenticationManager authenticationManager;
    private final TokenBasedRememberMeServices rememberMeServices;
    private final LoginThrottle throttle;
    private final SecurityContextRepository contextRepository = new HttpSessionSecurityContextRepository();

    public AuthController(AuthenticationManager authenticationManager,
                          TokenBasedRememberMeServices rememberMeServices,
                          LoginThrottle throttle) {
        this.authenticationManager = authenticationManager;
        this.rememberMeServices = rememberMeServices;
        this.throttle = throttle;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody @Valid LoginRequest body,
                                   HttpServletRequest request, HttpServletResponse response) {
        String username = UserService.normalizeUsername(body.username());
        if (throttle.isBlocked(username)) {
            log.warn("Login bloqueado para '{}': muitas tentativas erradas.", safe(username));
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(Map.of("message", "Muitas tentativas erradas. Aguarde alguns minutos e tente de novo."));
        }

        Authentication auth;
        try {
            auth = authenticationManager.authenticate(
                    UsernamePasswordAuthenticationToken.unauthenticated(username, body.password()));
        } catch (AuthenticationException e) {
            throttle.recordFailure(username);
            log.warn("Login recusado para '{}' (usuario ou senha incorretos).", safe(username));
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Usuário ou senha incorretos."));
        }
        throttle.reset(username);
        log.info("Login de '{}'{}.", username, Boolean.TRUE.equals(body.remember()) ? " (manter conectada)" : "");

        // Sessão nova a cada login (evita fixação de sessão)
        HttpSession old = request.getSession(false);
        if (old != null) {
            old.invalidate();
        }
        request.getSession(true);

        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(auth);
        SecurityContextHolder.setContext(context);
        contextRepository.saveContext(context, request, response);

        if (Boolean.TRUE.equals(body.remember())) {
            rememberMeServices.loginSuccess(request, response, auth);
        }
        return ResponseEntity.ok(UserResponse.of((CurrentUser) auth.getPrincipal()));
    }

    /** Nome digitado no login vai para o log: tira quebras de linha e limita o tamanho. */
    private static String safe(String text) {
        String clean = text.replaceAll("[^\\p{Print}]", "?");
        return clean.length() > 40 ? clean.substring(0, 40) + "..." : clean;
    }

    @GetMapping("/me")
    public UserResponse me(@AuthenticationPrincipal CurrentUser user) {
        return UserResponse.of(user);
    }
}
