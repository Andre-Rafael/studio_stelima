package estetica.stelima.model.converter;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

/**
 * Grava data e hora (LocalDateTime) como texto "yyyy-MM-ddTHH:mm:ss.SSS".
 * Mesmo motivo do {@link LocalTimeTextConverter}: texto nao depende do fuso
 * do servidor e ordena corretamente.
 */
@Converter(autoApply = true)
public class LocalDateTimeTextConverter implements AttributeConverter<LocalDateTime, String> {

    static final DateTimeFormatter FORMAT = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss.SSS");

    @Override
    public String convertToDatabaseColumn(LocalDateTime value) {
        return value == null ? null : value.format(FORMAT);
    }

    @Override
    public LocalDateTime convertToEntityAttribute(String value) {
        return value == null || value.isBlank() ? null : LocalDateTime.parse(value.trim().replace(' ', 'T'));
    }
}
