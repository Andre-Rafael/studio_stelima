package estetica.stelima.config;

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
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.logout.HttpStatusReturningLogoutSuccessHandler;
import org.springframework.security.web.authentication.logout.LogoutFilter;
import org.springframework.security.web.authentication.rememberme.RememberMeAuthenticationFilter;
import org.springframework.security.web.authentication.rememberme.TokenBasedRememberMeServices;
import org.springframework.security.web.context.SecurityContextHolderFilter;

import estetica.stelima.security.RequestLogFilter;

/**
 * Login do painel. Os usuarios ficam na tabela USUARIO (ver UserService);
 * cada um so enxerga os proprios dados (ver OwnerTenantResolver).
 *
 * - Sessao por cookie (JSESSIONID); o frontend fala com a API pela mesma origem.
 * - "Manter conectada": cookie remember-me de 30 dias, assinado com a chave
 *   do RememberMeKey e com o hash da senha (trocar a senha desconecta os aparelhos).
 * - Protecao contra CSRF: ver {@link RequireCustomHeaderFilter}.
 */
@Configuration
public class SecurityConfig {

    private static final Logger log = LoggerFactory.getLogger(SecurityConfig.class);
    private static final int REMEMBER_ME_SECONDS = 30 * 24 * 60 * 60;
    private static final HttpStatusReturningLogoutSuccessHandler NO_CONTENT =
            new HttpStatusReturningLogoutSuccessHandler(HttpStatus.NO_CONTENT);

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    AuthenticationManager authenticationManager(UserDetailsService users, PasswordEncoder encoder) {
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider(users);
        provider.setPasswordEncoder(encoder);
        ProviderManager manager = new ProviderManager(provider);
        // O hash fica no usuario da sessao: o remember-me precisa dele para assinar o cookie.
        manager.setEraseCredentialsAfterAuthentication(false);
        return manager;
    }

    @Bean
    TokenBasedRememberMeServices rememberMeServices(RememberMeKey key, UserDetailsService users,
                                                    @Value("${app.auth.cookie-secure}") boolean cookieSecure) {
        TokenBasedRememberMeServices services = new TokenBasedRememberMeServices(
                key.value(), users, TokenBasedRememberMeServices.RememberMeTokenAlgorithm.SHA256);
        services.setTokenValiditySeconds(REMEMBER_ME_SECONDS);
        services.setAlwaysRemember(true); // o AuthController so chama quando a usuaria marcou a opcao
        services.setUseSecureCookie(cookieSecure);
        return services;
    }

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http, TokenBasedRememberMeServices rememberMe) throws Exception {
        http
                // CSRF tratado pelo RequireCustomHeaderFilter (cabecalho X-Requested-With)
                .csrf(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/auth/login", "/error").permitAll()
                        .anyRequest().authenticated())
                // API: sem redirecionar para pagina de login, so 401
                .exceptionHandling(e -> e.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
                .rememberMe(r -> r.rememberMeServices(rememberMe))
                .logout(l -> l
                        .logoutUrl("/auth/logout")
                        .deleteCookies("JSESSIONID")
                        .logoutSuccessHandler((request, response, auth) -> {
                            if (auth != null) {
                                log.info("Logout de '{}'.", auth.getName());
                            }
                            NO_CONTENT.onLogoutSuccess(request, response, auth);
                        }))
                .addFilterBefore(new RequireCustomHeaderFilter(), LogoutFilter.class)
                // Logs: uma linha por requisicao e o usuario em todas as linhas
                .addFilterAfter(new RequestLogFilter(), SecurityContextHolderFilter.class)
                .addFilterAfter(new RequestLogFilter.UserMdcFilter(), RememberMeAuthenticationFilter.class);
        return http.build();
    }
}
