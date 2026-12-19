package estetica.stelima.config;

import java.nio.file.Path;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import estetica.stelima.repository.AppUserRepository;

/** Ao subir, mostra onde estao o banco e as fotos e quantos usuarios existem. */
@Component
@Order(Ordered.LOWEST_PRECEDENCE)
public class StartupInfoLogger implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(StartupInfoLogger.class);

    private final AppUserRepository users;
    private final String datasourceUrl;
    private final String uploadDir;

    public StartupInfoLogger(AppUserRepository users,
                             @Value("${spring.datasource.url}") String datasourceUrl,
                             @Value("${file.upload-dir}") String uploadDir) {
        this.users = users;
        this.datasourceUrl = datasourceUrl;
        this.uploadDir = uploadDir;
    }

    @Override
    public void run(ApplicationArguments args) {
        String db = datasourceUrl.startsWith("jdbc:sqlite:")
                ? Path.of(datasourceUrl.substring("jdbc:sqlite:".length())).toAbsolutePath().toString()
                : datasourceUrl.replaceAll("//[^@/]*@", "//***@"); // nunca mostrar usuario/senha de um banco externo
        log.info("Banco de dados: {}", db);
        log.info("Pasta de fotos: {}", Path.of(uploadDir).toAbsolutePath());
        log.info("Usuarios cadastrados: {}", users.count());
    }
}
