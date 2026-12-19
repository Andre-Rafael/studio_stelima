package estetica.stelima.controllers;

import java.nio.file.Path;
import java.time.Duration;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import estetica.stelima.dto.request.AppointmentRequestDTO;
import estetica.stelima.dto.response.AppointmentResponseDTO;
import estetica.stelima.dto.response.PhotoResponseDTO;
import estetica.stelima.model.Appointment;
import estetica.stelima.model.PhotosAppointment;
import estetica.stelima.model.enums.FotoTipo;
import estetica.stelima.service.AppointmentService;
import estetica.stelima.service.PhotoService;

@RestController
@RequestMapping("/agendamento")
public class AppointmentController {

    @Autowired
    AppointmentService appointmentService;

    @Autowired
    PhotoService photoService;

    @GetMapping()
    public List<AppointmentResponseDTO> getAllAgendamento() {
        return appointmentService.getAllAgendamentos()
                .stream()
                .map(AppointmentResponseDTO::fromEntity)
                .toList();
    }

    @GetMapping("/{id}")
    public AppointmentResponseDTO getAgendamentoById(@PathVariable("id") UUID id) {
        return AppointmentResponseDTO.fromEntity(appointmentService.getAgendamentoById(id));
    }

    @PostMapping()
    public void createAgendamento(@RequestBody AppointmentRequestDTO request) {
        appointmentService.createAppointment(request.toEntity());
    }

    @DeleteMapping("/{id}")
    public void cancelAgendamento(@PathVariable("id") UUID id) {
        appointmentService.deleteAgendamento(id);
    }

    @PutMapping("/{id}")
    public AppointmentResponseDTO updateAgendamento(@PathVariable("id") UUID id,
            @RequestBody AppointmentRequestDTO request) {
        Appointment agendamento = request.toEntity();
        agendamento.setId(id);
        return AppointmentResponseDTO.fromEntity(appointmentService.updateAgendamento(agendamento));
    }

    /* ---------- Fotos de antes e depois ---------- */

    @GetMapping("/{id}/fotos")
    public List<PhotoResponseDTO> getPhotosByAppointmentId(@PathVariable("id") UUID id) {
        return photoService.getPhotoByAppointmentId(id)
                .stream()
                .sorted(Comparator.comparing(PhotosAppointment::getCreatedAt,
                        Comparator.nullsFirst(Comparator.naturalOrder())))
                .map(PhotoResponseDTO::fromEntity)
                .toList();
    }

    @PostMapping(path = "/{id}/fotos", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public PhotoResponseDTO addPhoto(
            @PathVariable("id") UUID id,
            @RequestPart("file") MultipartFile file,
            @RequestParam("tipo") FotoTipo tipo,
            @RequestParam(name = "descricao", required = false) String descricao) {
        Appointment appointment = appointmentService.getAgendamentoById(id);
        return PhotoResponseDTO.fromEntity(photoService.savePhoto(appointment, file, tipo, descricao));
    }

    /** Devolve a imagem em si, para usar em <img src>. */
    @GetMapping("/fotos/{photoId}/arquivo")
    public ResponseEntity<Resource> getPhotoFile(@PathVariable("photoId") UUID photoId) {
        Path file = photoService.getPhotoFile(photoService.getPhotoById(photoId));
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(PhotoService.mediaType(file)))
                // Fotos de clientes: cache so no navegador, nunca em proxies.
                .cacheControl(CacheControl.maxAge(Duration.ofDays(7)).cachePrivate())
                .header("X-Content-Type-Options", "nosniff")
                .body(new FileSystemResource(file));
    }

    @DeleteMapping("/fotos/{photoId}")
    public void deletePhoto(@PathVariable("photoId") UUID photoId) {
        photoService.deletePhoto(photoId);
    }
}
