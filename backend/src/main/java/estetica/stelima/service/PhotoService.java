package estetica.stelima.service;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import estetica.stelima.model.Appointment;
import estetica.stelima.model.PhotosAppointment;
import estetica.stelima.model.enums.FotoTipo;
import estetica.stelima.repository.PhotosAppointmentRepository;

/**
 * Fotos de antes e depois dos atendimentos. Os arquivos ficam na pasta de
 * uploads com nome gerado (UUID); o banco guarda so o nome do arquivo.
 */
@Service
public class PhotoService {

    private static final Logger log = LoggerFactory.getLogger(PhotoService.class);

    /** Formatos aceitos, reconhecidos pelos primeiros bytes do arquivo (nao pelo nome). */
    public enum ImageFormat {
        JPEG("jpg", "image/jpeg"),
        PNG("png", "image/png"),
        WEBP("webp", "image/webp");

        public final String extension;
        public final String mediaType;

        ImageFormat(String extension, String mediaType) {
            this.extension = extension;
            this.mediaType = mediaType;
        }

        static ImageFormat fromExtension(String fileName) {
            for (ImageFormat f : values()) {
                if (fileName.endsWith("." + f.extension)) {
                    return f;
                }
            }
            return null;
        }
    }

    @Autowired
    PhotosAppointmentRepository photosAppointmentRepository;

    @Value("${file.upload-dir}")
    private String uploadDir;

    private Path photosDir() throws IOException {
        Path dir = Paths.get(uploadDir, "fotos").toAbsolutePath().normalize();
        Files.createDirectories(dir);
        return dir;
    }

    /** Identifica JPEG, PNG ou WEBP pela assinatura do arquivo. */
    static ImageFormat detectFormat(byte[] head) {
        if (head.length >= 3 && (head[0] & 0xFF) == 0xFF && (head[1] & 0xFF) == 0xD8 && (head[2] & 0xFF) == 0xFF) {
            return ImageFormat.JPEG;
        }
        if (head.length >= 8 && (head[0] & 0xFF) == 0x89 && head[1] == 'P' && head[2] == 'N' && head[3] == 'G') {
            return ImageFormat.PNG;
        }
        if (head.length >= 12 && head[0] == 'R' && head[1] == 'I' && head[2] == 'F' && head[3] == 'F'
                && head[8] == 'W' && head[9] == 'E' && head[10] == 'B' && head[11] == 'P') {
            return ImageFormat.WEBP;
        }
        return null;
    }

    public PhotosAppointment savePhoto(Appointment appointment, MultipartFile file, FotoTipo tipo, String descricao) {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Envie uma imagem.");
        }
        if (tipo == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe se a foto e de antes ou de depois.");
        }
        try {
            byte[] head;
            try (InputStream in = file.getInputStream()) {
                head = in.readNBytes(12);
            }
            ImageFormat format = detectFormat(head);
            if (format == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Formato nao suportado. Use JPG, PNG ou WEBP.");
            }
            String fileName = UUID.randomUUID() + "." + format.extension;
            try (InputStream in = file.getInputStream()) {
                Files.copy(in, photosDir().resolve(fileName), StandardCopyOption.REPLACE_EXISTING);
            }

            PhotosAppointment photo = new PhotosAppointment();
            photo.setAppointment(appointment);
            photo.setPhotoUrl(fileName);
            photo.setTipo(tipo);
            photo.setDescription(descricao == null || descricao.isBlank() ? null : descricao.trim());
            photo.setCreatedAt(LocalDateTime.now().truncatedTo(ChronoUnit.SECONDS));
            PhotosAppointment saved = photosAppointmentRepository.save(photo);
            log.info("Foto {} salva no agendamento {} ({}, {} bytes)", saved.getId(), appointment.getId(), tipo, file.getSize());
            return saved;
        } catch (IOException e) {
            log.error("Falha ao gravar foto do agendamento {} em disco", appointment.getId(), e);
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Nao foi possivel salvar a foto.", e);
        }
    }

    public PhotosAppointment getPhotoById(UUID id) {
        return photosAppointmentRepository.findById(id).orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Foto nao encontrada: " + id));
    }

    /**
     * Caminho do arquivo da foto, garantido dentro da pasta de fotos.
     * Fotos antigas, gravadas antes deste formato, podem nao ter arquivo.
     */
    public Path getPhotoFile(PhotosAppointment photo) {
        try {
            Path dir = photosDir();
            Path file = dir.resolve(photo.getPhotoUrl()).normalize();
            if (!file.startsWith(dir) || !Files.isRegularFile(file) || ImageFormat.fromExtension(file.toString()) == null) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Arquivo da foto nao encontrado.");
            }
            return file;
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Arquivo da foto nao encontrado.", e);
        }
    }

    public static String mediaType(Path file) {
        ImageFormat f = ImageFormat.fromExtension(file.getFileName().toString());
        return f == null ? "application/octet-stream" : f.mediaType;
    }

    public List<PhotosAppointment> getPhotoByAppointmentId(UUID appointmentId) {
        return photosAppointmentRepository.findByAppointmentId(appointmentId);
    }

    /** Apaga a foto do banco e o arquivo do disco. */
    public void deletePhoto(UUID id) {
        PhotosAppointment photo = getPhotoById(id);
        photosAppointmentRepository.delete(photo);
        log.info("Foto removida: {}", id);
        try {
            Path dir = photosDir();
            Path file = dir.resolve(photo.getPhotoUrl()).normalize();
            if (file.startsWith(dir)) {
                Files.deleteIfExists(file);
            }
        } catch (IOException e) {
            // O registro ja saiu do banco; um arquivo orfao nao afeta o sistema.
            log.warn("Nao foi possivel apagar o arquivo da foto {}: {}", id, e.getMessage());
        }
    }
}
