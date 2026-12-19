package estetica.stelima.config;

import java.util.List;

import javax.sql.DataSource;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.jpa.autoconfigure.EntityManagerFactoryDependsOnPostProcessor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;

/**
 * Cria a coluna OWNER_ID (dono do registro) nas tabelas que ja existem,
 * ANTES do Hibernate iniciar.
 *
 * O Hibernate cria colunas @TenantId como NOT NULL, e o SQLite nao aceita
 * adicionar uma coluna NOT NULL sem valor padrao numa tabela com dados.
 * Criando a coluna aqui (aceitando nulo), o Hibernate ve que ela ja existe e
 * segue; o OwnerMigration preenche os registros antigos depois.
 */
@Configuration
public class OwnerColumnPreMigration {

    private static final Logger log = LoggerFactory.getLogger(OwnerColumnPreMigration.class);

    /** Tabelas das entidades com @TenantId (manter em dia ao criar entidades novas). */
    static final List<String> OWNED_TABLES = List.of(
            "CLIENTE", "PROFISSIONAL", "SERVICO", "APPOINTMENT", "PHOTOS_APPOINTMENT",
            "ANAMNESE_PERGUNTA", "ANAMNESE_FICHA", "ANAMNESE_RESPOSTA");

    @Bean
    static EntityManagerFactoryDependsOnPostProcessor ownerColumnBeforeHibernate() {
        return new EntityManagerFactoryDependsOnPostProcessor("ownerColumnPreMigrationRunner");
    }

    @Bean
    Object ownerColumnPreMigrationRunner(DataSource dataSource) {
        JdbcTemplate jdbc = new JdbcTemplate(dataSource);
        for (String table : OWNED_TABLES) {
            List<String> columns = jdbc.query("PRAGMA table_info('" + table + "')", (rs, i) -> rs.getString("name"));
            if (columns.isEmpty() || columns.stream().anyMatch(c -> c.equalsIgnoreCase("OWNER_ID"))) {
                continue; // tabela ainda nao existe (o Hibernate cria) ou ja migrada
            }
            jdbc.execute("ALTER TABLE " + table + " ADD COLUMN OWNER_ID VARCHAR(36)");
            log.info("Coluna OWNER_ID criada em {}.", table);
        }
        return new Object();
    }
}
