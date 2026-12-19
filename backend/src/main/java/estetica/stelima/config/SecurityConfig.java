package estetica.stelima.config;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.logout.HttpStatusReturningLogoutSuccessHandler;
import org.springframework.security.web.authentication.logout.LogoutFilter;
import org.springframework.security.web.authentication.rememberme.TokenBasedRememberMeServices;

/**
 * Login do painel: um único usuário, definido pelas variáveis
 * APP_AUTH_USERNAME e APP_AUTH_PASSWORD.
 *
 * - Sessão por cookie (JSESSIONID); o frontend fala com a API pela mesma origem.
 * - "Manter conectada": cookie remember-me de 30 dias, que sobrevive a deploys.
 * - Proteção contra CSRF: ver {@link RequireCustomHeaderFilter}.
 */
@Configuration
public class SecurityConfig {

    private static final Logger log = LoggerFactory.getLogger(SecurityConfig.class);
    private static final int REMEMBER_ME_SECONDS = 30 * 24 * 60 * 60;

    /** Usuário e senha em texto puro, resolvidos uma vez na inicialização. */
    public record AuthCredentials(String username, String password) {}

    @Bean
    AuthCredentials authCredentials(@Value("${app.auth.username}") String username,
                                    @Value("${app.auth.password}") String password) {
        if (password == null || password.isBlank()) {
            password = UUID.randomUUID().toString().substring(0, 13);
            log.warn("APP_AUTH_PASSWORD não definida. Senha temporária do usuário '{}': {}", username, password);
        }
        return new AuthCredentials(username.trim(), password);
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    UserDetailsService userDetailsService(AuthCredentials credentials, PasswordEncoder encoder) {
        return new InMemoryUserDetailsManager(User.withUsername(credentials.username())
                .password(encoder.encode(credentials.password()))
                .roles("ADMIN")
                .build());
    }

    @Bean
    AuthenticationManager authenticationManager(UserDetailsService users, PasswordEncoder encoder) {
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider(users);
        provider.setPasswordEncoder(encoder);
        return new ProviderManager(provider);
    }

    @Bean
    TokenBasedRememberMeServices rememberMeServices(AuthCredentials credentials, UserDetailsService users,
                                                    @Value("${app.auth.cookie-secure}") boolean cookieSecure) {
        // A chave vem da senha: trocar a senha derruba todos os "manter conectada".
        String fingerprint = sha256("stelima-remember-me:" + credentials.username() + ":" + credentials.password());
        TokenBasedRememberMeServices services = new StableRememberMeServices(fingerprint, users);
        services.setTokenValiditySeconds(REMEMBER_ME_SECONDS);
        services.setAlwaysRemember(true); // o AuthController só chama quando a usuária marcou a opção
        services.setUseSecureCookie(cookieSecure);
        return services;
    }

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http, TokenBasedRememberMeServices rememberMe) throws Exception {
        http
                // CSRF tratado pelo RequireCustomHeaderFilter (cabeçalho X-Requested-With)
                .csrf(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/auth/login", "/error").permitAll()
                        .anyRequest().authenticated())
                // API: sem redirecionar para página de login, só 401
                .exceptionHandling(e -> e.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
                .rememberMe(r -> r.rememberMeServices(rememberMe))
                .logout(l -> l
                        .logoutUrl("/auth/logout")
                        .deleteCookies("JSESSIONID")
                        .logoutSuccessHandler(new HttpStatusReturningLogoutSuccessHandler(HttpStatus.NO_CONTENT)))
                .addFilterBefore(new RequireCustomHeaderFilter(), LogoutFilter.class);
        return http.build();
    }

    static String sha256(String value) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    /**
     * O remember-me padrão assina o token com o hash BCrypt da senha, que muda a
     * cada inicialização (salt aleatório) e derrubaria o login a cada deploy.
     * Aqui a assinatura usa a chave (derivada da senha), que é estável.
     */
    static class StableRememberMeServices extends TokenBasedRememberMeServices {
        StableRememberMeServices(String key, UserDetailsService users) {
            super(key, users, RememberMeTokenAlgorithm.SHA256);
        }

        @Override
        protected String makeTokenSignature(long tokenExpiryTime, String username, String password,
                                            RememberMeTokenAlgorithm algorithm) {
            return super.makeTokenSignature(tokenExpiryTime, username, "", algorithm);
        }
    }
}
