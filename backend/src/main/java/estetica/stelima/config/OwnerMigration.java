package estetica.stelima.config;

import java.util.UUID;

import org.hibernate.annotations.TenantId;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import estetica.stelima.model.AppUser;
import estetica.stelima.repository.AppUserRepository;
import estetica.stelima.service.UserService;
import jakarta.persistence.EntityManagerFactory;
import jakarta.persistence.Table;
import jakarta.persistence.metamodel.EntityType;

/**
 * Roda a cada inicializacao, depois das outras migracoes:
 *
 * 1. Se ainda nao existe nenhum usuario, cria o primeiro com
 *    APP_AUTH_USERNAME / APP_AUTH_PASSWORD (sem senha definida, gera uma
 *    temporaria e mostra no log). Depois disso essas variaveis nao sao mais
 *    usadas: os usuarios ficam no banco.
 * 2. Todo registro sem dono (dados de antes do cadastro de usuarios) passa a
 *    pertencer ao primeiro usuario criado.
 */
@Component
@Order(Ordered.LOWEST_PRECEDENCE)
public class OwnerMigration implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(OwnerMigration.class);

    private final AppUserRepository users;
    private final UserService userService;
    private final JdbcTemplate jdbc;
    private final EntityManagerFactory emf;
    private final String initialUsername;
    private final String initialPassword;

    public OwnerMigration(AppUserRepository users, UserService userService, JdbcTemplate jdbc,
                          EntityManagerFactory emf,
                          @Value("${app.auth.username}") String initialUsername,
                          @Value("${app.auth.password}") String initialPassword) {
        this.users = users;
        this.userService = userService;
        this.jdbc = jdbc;
        this.emf = emf;
        this.initialUsername = initialUsername;
        this.initialPassword = initialPassword;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (users.count() == 0) {
            String password = initialPassword;
            if (password == null || password.isBlank()) {
                password = UUID.randomUUID().toString().substring(0, 13);
                log.warn("APP_AUTH_PASSWORD nao definida. Senha temporaria do usuario '{}': {}"
                        + " (troque na tela Usuarios).", UserService.normalizeUsername(initialUsername), password);
            }
            String username = UserService.normalizeUsername(initialUsername);
            String nome = username.isEmpty() ? username : Character.toUpperCase(username.charAt(0)) + username.substring(1);
            AppUser created = userService.create(username, nome, password);
            log.info("Primeiro usuario criado: '{}'.", created.getUsername());
        }

        AppUser firstUser = users.findFirstByOrderByCriadoEmAsc().orElseThrow();
        String owner = firstUser.getId().toString();
        for (EntityType<?> entity : emf.getMetamodel().getEntities()) {
            Class<?> type = entity.getJavaType();
            if (!hasTenantId(type)) {
                continue;
            }
            Table table = type.getAnnotation(Table.class);
            String tableName = table != null && !table.name().isBlank() ? table.name() : entity.getName();
            int updated = jdbc.update("UPDATE " + tableName + " SET OWNER_ID = ? WHERE OWNER_ID IS NULL", owner);
            if (updated > 0) {
                log.info("{}: {} registro(s) sem dono atribuido(s) a '{}'.", tableName, updated, firstUser.getUsername());
            }
        }
    }

    private static boolean hasTenantId(Class<?> type) {
        for (var field : type.getDeclaredFields()) {
            if (field.isAnnotationPresent(TenantId.class)) {
                return true;
            }
        }
        return false;
    }
}
