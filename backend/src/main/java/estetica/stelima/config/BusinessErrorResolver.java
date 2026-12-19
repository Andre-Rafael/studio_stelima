package estetica.stelima.config;

import java.io.IOException;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.Ordered;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerExceptionResolver;
import org.springframework.web.servlet.ModelAndView;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * Os servicos lancam RuntimeException generica para erros de negocio
 * ("Client not found with id ...", "O desconto nao pode ser negativo." etc.).
 * Sem isto, viravam erro 500 com stack trace inteiro no log.
 *
 * Aqui: mensagem com "not found" -> 404; as demais -> 400. O log fica com
 * uma linha curta, e a resposta continua no formato padrao do Spring
 * ({"message": ...}), que o frontend ja mostra para a usuaria.
 *
 * So trata a classe RuntimeException exata: qualquer outra excecao segue o
 * caminho normal (e um erro inesperado continua logado com stack trace).
 */
@Component
public class BusinessErrorResolver implements HandlerExceptionResolver, Ordered {

    private static final Logger log = LoggerFactory.getLogger(BusinessErrorResolver.class);

    @Override
    public ModelAndView resolveException(HttpServletRequest request, HttpServletResponse response,
                                         Object handler, Exception ex) {
        if (ex.getClass() != RuntimeException.class) {
            return null;
        }
        String message = ex.getMessage() == null ? "Requisicao invalida." : ex.getMessage();
        HttpStatus status = message.toLowerCase().contains("not found") ? HttpStatus.NOT_FOUND : HttpStatus.BAD_REQUEST;
        log.warn("{} {} -> {}: {}", request.getMethod(), request.getRequestURI(), status.value(), message);
        try {
            response.sendError(status.value(), message);
        } catch (IOException e) {
            return null;
        }
        return new ModelAndView();
    }

    @Override
    public int getOrder() {
        return Ordered.HIGHEST_PRECEDENCE;
    }
}
