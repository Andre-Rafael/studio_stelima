package estetica.stelima.config;

import java.security.SecureRandom;
import java.util.HexFormat;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Chave secreta que assina o cookie "manter conectada". Vem de
 * APP_AUTH_SECRET ou, se ela nao existir, e gerada uma vez e guardada no
 * banco, para continuar a mesma depois de reinicios e deploys.
 */
@Component
public class RememberMeKey {

    private final String value;

    public RememberMeKey(JdbcTemplate jdbc, @Value("${app.auth.secret:}") String configured) {
        if (configured != null && !configured.isBlank()) {
            this.value = configured;
            return;
        }
        jdbc.execute("CREATE TABLE IF NOT EXISTS APP_CONFIG (CHAVE TEXT PRIMARY KEY, VALOR TEXT NOT NULL)");
        List<String> stored = jdbc.queryForList("SELECT VALOR FROM APP_CONFIG WHERE CHAVE = 'remember_me_key'", String.class);
        if (!stored.isEmpty()) {
            this.value = stored.get(0);
            return;
        }
        byte[] random = new byte[32];
        new SecureRandom().nextBytes(random);
        String generated = HexFormat.of().formatHex(random);
        jdbc.update("INSERT INTO APP_CONFIG (CHAVE, VALOR) VALUES ('remember_me_key', ?)", generated);
        this.value = generated;
    }

    public String value() {
        return value;
    }
}
