package estetica.stelima.config;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Migra bancos antigos, em que cada agendamento tinha um unico servico
 * (coluna APPOINTMENT.SERVICO_ID), para a tabela de juncao
 * APPOINTMENT_SERVICO criada pelo Hibernate.
 *
 * O ddl-auto=update cria a nova tabela mas nao remove a coluna antiga,
 * que e NOT NULL e impediria novos inserts. Por isso copiamos os vinculos
 * existentes e removemos a coluna. E idempotente: se a coluna nao existe,
 * nao faz nada.
 */
@Component
public class AppointmentOfferingsMigration implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AppointmentOfferingsMigration.class);

    private final JdbcTemplate jdbc;

    public AppointmentOfferingsMigration(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public void run(ApplicationArguments args) {
        List<String> columns = jdbc.query(
                "PRAGMA table_info('APPOINTMENT')",
                (rs, i) -> rs.getString("name"));
        boolean hasLegacyColumn = columns.stream().anyMatch(c -> c.equalsIgnoreCase("SERVICO_ID"));
        if (!hasLegacyColumn) {
            return;
        }

        int copied = jdbc.update("""
                INSERT INTO APPOINTMENT_SERVICO (APPOINTMENT_ID, SERVICO_ID)
                SELECT a.ID, a.SERVICO_ID
                FROM APPOINTMENT a
                WHERE a.SERVICO_ID IS NOT NULL
                  AND NOT EXISTS (
                      SELECT 1 FROM APPOINTMENT_SERVICO j
                      WHERE j.APPOINTMENT_ID = a.ID AND j.SERVICO_ID = a.SERVICO_ID)
                """);
        jdbc.execute("ALTER TABLE APPOINTMENT DROP COLUMN SERVICO_ID");
        log.info("Migracao de servicos do agendamento: {} vinculo(s) copiado(s) e coluna APPOINTMENT.SERVICO_ID removida.", copied);
    }
}
