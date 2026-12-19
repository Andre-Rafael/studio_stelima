package estetica.stelima.security;

import java.io.IOException;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.web.filter.OncePerRequestFilter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * Uma linha de log por requisicao: metodo, caminho, status, tempo e usuario.
 * Ex.: "POST /client -> 200 (35 ms)".
 *
 * Tambem coloca o usuario logado no MDC ("user"), que aparece em TODAS as
 * linhas de log da requisicao (ver logging.pattern.correlation).
 * Nao registra corpo nem query string, para nao vazar dados de clientes.
 *
 * Fica logo depois do SecurityContextHolderFilter: envolve o resto da cadeia
 * do Spring Security, entao registra tambem as respostas 401/403.
 */
public class RequestLogFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger("estetica.stelima.http");
    static final String MDC_USER = "user";

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        long start = System.nanoTime();
        try {
            chain.doFilter(request, response);
        } finally {
            long ms = (System.nanoTime() - start) / 1_000_000;
            CurrentUser user = CurrentUser.get();
            if (user != null) {
                MDC.put(MDC_USER, user.username());
            }
            int status = response.getStatus();
            String line = "{} {} -> {} ({} ms)";
            if (status >= 500) {
                log.error(line, request.getMethod(), request.getRequestURI(), status, ms);
            } else if (status >= 400) {
                log.warn(line, request.getMethod(), request.getRequestURI(), status, ms);
            } else {
                log.info(line, request.getMethod(), request.getRequestURI(), status, ms);
            }
            MDC.remove(MDC_USER);
        }
    }

    /** Coloca o usuario no MDC assim que a autenticacao (sessao ou "manter conectada") e resolvida. */
    public static class UserMdcFilter extends OncePerRequestFilter {
        @Override
        protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
                throws ServletException, IOException {
            CurrentUser user = CurrentUser.get();
            if (user != null) {
                MDC.put(MDC_USER, user.username());
            }
            chain.doFilter(request, response);
        }
    }
}
