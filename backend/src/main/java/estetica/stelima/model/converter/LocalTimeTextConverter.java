package estetica.stelima.model.converter;

import java.time.LocalTime;
import java.time.format.DateTimeFormatter;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

/**
 * Grava horarios (LocalTime) como texto "HH:mm:ss".
 *
 * Sem isso o driver do SQLite grava milissegundos calculados no fuso do
 * servidor, e o mesmo banco mostra horarios diferentes em servidores com
 * fusos diferentes. Texto nao depende de fuso.
 */
@Converter(autoApply = true)
public class LocalTimeTextConverter implements AttributeConverter<LocalTime, String> {

    static final DateTimeFormatter FORMAT = DateTimeFormatter.ofPattern("HH:mm:ss");

    @Override
    public String convertToDatabaseColumn(LocalTime value) {
        return value == null ? null : value.format(FORMAT);
    }

    @Override
    public LocalTime convertToEntityAttribute(String value) {
        return value == null || value.isBlank() ? null : LocalTime.parse(value.trim());
    }
}
