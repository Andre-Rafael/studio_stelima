package estetica.stelima.model.enums;

/**
 * Tipo de resposta esperado para uma pergunta da anamnese.
 */
public enum TipoResposta {
    /** Resposta em texto livre. */
    TEXTO,
    /** Resposta "SIM" ou "NAO". */
    SIM_NAO,
    /** Escolha de uma das opcoes cadastradas na pergunta. */
    MULTIPLA_ESCOLHA
}
