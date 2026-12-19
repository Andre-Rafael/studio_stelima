package estetica.stelima.security;

import java.util.Map;

import org.hibernate.cfg.AvailableSettings;
import org.hibernate.context.spi.CurrentTenantIdentifierResolver;
import org.springframework.boot.hibernate.autoconfigure.HibernatePropertiesCustomizer;
import org.springframework.stereotype.Component;

/**
 * Diz ao Hibernate quem e o dono (tenant) da requisicao atual: o id do
 * usuario logado. Toda entidade com @TenantId passa a ser filtrada por ele
 * e recebe esse valor ao ser criada.
 *
 * Sem usuario logado (inicializacao, tela de login), devolve um valor que
 * nao pertence a ninguem: nenhuma consulta enxerga dados.
 */
@Component
public class OwnerTenantResolver implements CurrentTenantIdentifierResolver<String>, HibernatePropertiesCustomizer {

    public static final String NO_OWNER = "-";

    @Override
    public String resolveCurrentTenantIdentifier() {
        CurrentUser user = CurrentUser.get();
        return user != null ? user.id().toString() : NO_OWNER;
    }

    @Override
    public boolean validateExistingCurrentSessions() {
        return false;
    }

    @Override
    public void customize(Map<String, Object> hibernateProperties) {
        hibernateProperties.put(AvailableSettings.MULTI_TENANT_IDENTIFIER_RESOLVER, this);
    }
}
