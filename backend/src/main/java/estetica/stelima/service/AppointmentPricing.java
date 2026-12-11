package estetica.stelima.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

import estetica.stelima.model.Appointment;
import estetica.stelima.model.Offering;
import estetica.stelima.model.enums.TipoDesconto;

/**
 * Calculos de valores de um agendamento: subtotal dos servicos, desconto e
 * total. Tudo em BigDecimal com 2 casas para evitar erros de ponto flutuante.
 */
public final class AppointmentPricing {

    private static final BigDecimal CEM = new BigDecimal("100");

    private AppointmentPricing() {
    }

    private static BigDecimal money(BigDecimal value) {
        return value.setScale(2, RoundingMode.HALF_UP);
    }

    public static BigDecimal subtotal(List<Offering> offerings) {
        BigDecimal total = BigDecimal.ZERO;
        if (offerings != null) {
            for (Offering offering : offerings) {
                if (offering != null && offering.getPrice() != null) {
                    total = total.add(BigDecimal.valueOf(offering.getPrice()));
                }
            }
        }
        return money(total);
    }

    /** Valor em reais descontado do subtotal (nunca maior que o subtotal). */
    public static BigDecimal desconto(BigDecimal subtotal, TipoDesconto tipo, Double valor) {
        if (tipo == null || valor == null || valor <= 0) {
            return money(BigDecimal.ZERO);
        }
        BigDecimal informado = BigDecimal.valueOf(valor);
        BigDecimal desconto = tipo == TipoDesconto.PERCENTUAL
                ? subtotal.multiply(informado).divide(CEM, 2, RoundingMode.HALF_UP)
                : informado;
        return money(desconto.min(subtotal));
    }

    public static BigDecimal subtotal(Appointment a) {
        return subtotal(a.getOfferings());
    }

    public static BigDecimal desconto(Appointment a) {
        return desconto(subtotal(a), a.getDescontoTipo(), a.getDescontoValor());
    }

    public static BigDecimal total(Appointment a) {
        return subtotal(a).subtract(desconto(a));
    }
}
