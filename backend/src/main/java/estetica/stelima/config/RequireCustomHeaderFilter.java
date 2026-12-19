package estetica.stelima.config;

import java.io.IOException;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.filter.OncePerRequestFilter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * Proteção contra CSRF: toda requisição que altera dados precisa do cabeçalho
 * X-Requested-With. Um site de terceiros não consegue mandar esse cabeçalho
 * (o navegador exige CORS, que a API não libera), então não consegue usar o
 * cookie de login da usuária para criar ou apagar nada.
 */
public class RequireCustomHeaderFilter extends OncePerRequestFilter {

    public static final String HEADER = "X-Requested-With";
    private static final Set<String> SAFE_METHODS = Set.of("GET", "HEAD", "OPTIONS", "TRACE");

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String header = request.getHeader(HEADER);
        if (SAFE_METHODS.contains(request.getMethod()) || (header != null && !header.isBlank())) {
            chain.doFilter(request, response);
            return;
        }
        response.setStatus(HttpStatus.FORBIDDEN.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");
        response.getWriter().write("{\"message\":\"Requisição recusada (cabeçalho X-Requested-With ausente).\"}");
    }
}
