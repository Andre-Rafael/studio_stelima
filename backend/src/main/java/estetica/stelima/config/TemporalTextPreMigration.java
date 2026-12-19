package estetica.stelima.config;

import java.lang.reflect.Field;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import javax.sql.DataSource;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.beans.factory.config.BeanDefinition;
import org.springframework.boot.jpa.autoconfigure.EntityManagerFactoryDependsOnPostProcessor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.ClassPathScanningCandidateComponentProvider;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.type.filter.AnnotationTypeFilter;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.util.ClassUtils;

import estetica.stelima.model.converter.LocalDateTimeTextConverter;
import estetica.stelima.model.converter.LocalTimeTextConverter;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/**
 * Converte horarios antigos, gravados como milissegundos, para texto, ANTES do
 * Hibernate iniciar.
 *
 * O driver do SQLite gravava LocalTime/LocalDateTime como milissegundos
 * calculados no fuso do servidor da epoca. Agora os conversores gravam texto
 * (ver {@link LocalTimeTextConverter}). Aqui os horarios antigos sao lidos no
 * fuso em que foram gravados: APP_LEGACY_TIME_ZONE, ou o fuso do servidor.
 * So mexe em valores numericos, entao roda uma vez e depois nao faz nada.
 */
@Configuration
public class TemporalTextPreMigration {

    private static final Logger log = LoggerFactory.getLogger(TemporalTextPreMigration.class);

    @Bean
    static EntityManagerFactoryDependsOnPostProcessor temporalTextBeforeHibernate() {
        return new EntityManagerFactoryDependsOnPostProcessor("temporalTextPreMigrationRunner");
    }

    @Bean
    Object temporalTextPreMigrationRunner(DataSource dataSource,
            @Value("${app.legacy-time-zone:}") String legacyZoneName) {
        ZoneId zone = legacyZoneName.isBlank() ? ZoneId.systemDefault() : ZoneId.of(legacyZoneName.trim());
        JdbcTemplate jdbc = new JdbcTemplate(dataSource);

        for (Map.Entry<String, Map<String, Class<?>>> table : temporalColumns().entrySet()) {
            List<String> existing = jdbc.query("PRAGMA table_info('" + table.getKey() + "')",
                    (rs, i) -> rs.getString("name").toUpperCase());
            for (Map.Entry<String, Class<?>> col : table.getValue().entrySet()) {
                if (!existing.contains(col.getKey())) {
                    continue; // tabela ou coluna ainda nao existe (o Hibernate cria)
                }
                int converted = convertColumn(jdbc, table.getKey(), col.getKey(), col.getValue(), zone);
                if (converted > 0) {
                    log.info("{}.{}: {} valor(es) convertidos para texto (fuso de origem {}).",
                            table.getKey(), col.getKey(), converted, zone);
                }
            }
        }
        return new Object();
    }

    private static int convertColumn(JdbcTemplate jdbc, String table, String column, Class<?> type, ZoneId zone) {
        List<Object[]> rows = jdbc.query(
                "SELECT rowid, " + column + " FROM " + table + " WHERE typeof(" + column + ") IN ('integer', 'real')",
                (rs, i) -> new Object[] { rs.getLong(1), rs.getLong(2) });
        for (Object[] row : rows) {
            Instant instant = Instant.ofEpochMilli((Long) row[1]);
            // Horario digitado (hora do agendamento): volta ao valor que foi
            // digitado, lendo no fuso em que foi gravado. Data e hora (criado
            // em, pago em...) vem de LocalDateTime.now() e marca um instante
            // real: vira a hora local do fuso atual do servidor.
            String text = type == LocalTime.class
                    ? new LocalTimeTextConverter().convertToDatabaseColumn(instant.atZone(zone).toLocalTime())
                    : new LocalDateTimeTextConverter().convertToDatabaseColumn(
                            instant.atZone(ZoneId.systemDefault()).toLocalDateTime());
            jdbc.update("UPDATE " + table + " SET " + column + " = ? WHERE rowid = ?", text, row[0]);
        }
        return rows.size();
    }

    /** Tabela -> (coluna -> tipo) de todos os campos LocalTime/LocalDateTime das entidades. */
    private static Map<String, Map<String, Class<?>>> temporalColumns() {
        ClassPathScanningCandidateComponentProvider scanner = new ClassPathScanningCandidateComponentProvider(false);
        scanner.addIncludeFilter(new AnnotationTypeFilter(Entity.class));
        Map<String, Map<String, Class<?>>> result = new LinkedHashMap<>();
        for (BeanDefinition bd : scanner.findCandidateComponents("estetica.stelima.model")) {
            Class<?> entity = ClassUtils.resolveClassName(bd.getBeanClassName(), TemporalTextPreMigration.class.getClassLoader());
            Table t = entity.getAnnotation(Table.class);
            String table = (t != null && !t.name().isBlank() ? t.name() : snake(entity.getSimpleName())).toUpperCase();
            Map<String, Class<?>> cols = new LinkedHashMap<>();
            for (Field f : allFields(entity)) {
                if (f.getType() != LocalTime.class && f.getType() != LocalDateTime.class) {
                    continue;
                }
                Column c = f.getAnnotation(Column.class);
                String name = c != null && !c.name().isBlank() ? c.name() : snake(f.getName());
                cols.put(name.toUpperCase(), f.getType());
            }
            if (!cols.isEmpty()) {
                result.put(table, cols);
            }
        }
        return result;
    }

    private static List<Field> allFields(Class<?> type) {
        List<Field> fields = new ArrayList<>();
        for (Class<?> c = type; c != null && c != Object.class; c = c.getSuperclass()) {
            fields.addAll(List.of(c.getDeclaredFields()));
        }
        return fields;
    }

    private static String snake(String camel) {
        return camel.replaceAll("([a-z0-9])([A-Z])", "$1_$2");
    }
}
