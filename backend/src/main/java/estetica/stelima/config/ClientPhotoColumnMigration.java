package estetica.stelima.config;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Remove a coluna CLIENTE.INITIAL_PHOTO de bancos antigos.
 *
 * A foto inicial da cliente deixou de existir. O ddl-auto=update nao remove
 * colunas, e essa era NOT NULL: sem esta migracao, cadastrar uma cliente
 * falharia em bancos ja existentes. Os arquivos de foto ja gravados na pasta
 * de uploads nao sao apagados. E idempotente: se a coluna nao existe, nao faz
 * nada.
 */
@Component
public class ClientPhotoColumnMigration implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(ClientPhotoColumnMigration.class);

    private final JdbcTemplate jdbc;

    public ClientPhotoColumnMigration(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public void run(ApplicationArguments args) {
        List<String> columns = jdbc.query(
                "PRAGMA table_info('CLIENTE')",
                (rs, i) -> rs.getString("name"));
        if (columns.stream().noneMatch(c -> c.equalsIgnoreCase("INITIAL_PHOTO"))) {
            return;
        }
        jdbc.execute("ALTER TABLE CLIENTE DROP COLUMN INITIAL_PHOTO");
        log.info("Migracao: coluna CLIENTE.INITIAL_PHOTO removida (foto inicial da cliente descontinuada).");
    }
}
