package estetica.stelima.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import estetica.stelima.model.Client;
import estetica.stelima.repository.AnamneseFormRepository;
import estetica.stelima.repository.AppointmentRepository;
import estetica.stelima.repository.ClientRepository;

@Service
public class ClientService {

    private static final Logger log = LoggerFactory.getLogger(ClientService.class);

    @Autowired
    ClientRepository clientRepository;

    @Autowired
    AppointmentRepository appointmentRepository;

    @Autowired
    AnamneseFormRepository anamneseFormRepository;

    public void createClient(Client client) {
        client.setCreateAt(LocalDateTime.now());
        client.setUpdateAt(LocalDateTime.now());
        clientRepository.save(client);
        log.info("Cliente criado: {}", client.getId());
    }

    public Client updateClient(Client client) {
        Client clientFound = clientRepository.findById(client.getId()).orElse(null);
        if (clientFound != null) {
            clientFound.setName(client.getName());
            clientFound.setPhone(client.getPhone());
            clientFound.setEmail(client.getEmail());
            clientFound.setCpf(client.getCpf());
            clientFound.setBirthDate(client.getBirthDate());
            // Endereco nao e mais editado: o valor ja salvo e mantido.
            clientFound.setUpdateAt(LocalDateTime.now());
            log.info("Cliente atualizado: {}", clientFound.getId());

            return clientRepository.save(clientFound);
        } else {
            throw new RuntimeException("Client not found with id: " + client.getId());
        }
    }

    @Transactional
    public void deleteClient(UUID id) {
        Client clientFound = clientRepository.findById(id).orElse(null);
        if (clientFound != null) {
            // O SQLite nao garante a FK: apagar a cliente deixaria agendamentos orfaos
            // e quebraria a listagem de agendamentos.
            if (appointmentRepository.existsByClienteId(id)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Cliente possui agendamentos e nao pode ser removida");
            }
            // Fichas de anamnese sao dados de saude da cliente: saem junto com ela.
            anamneseFormRepository.deleteAll(anamneseFormRepository.findByClienteIdOrderByCriadoEmDesc(id));
            clientRepository.delete(clientFound);
            log.info("Cliente removido (com as fichas de anamnese): {}", id);
        } else {
            throw new RuntimeException("Client not found with id: " + id);
        }
    }

    public Client getClientById(UUID id) {
        return clientRepository.findById(id).orElseThrow(
            () -> new RuntimeException("Client not found with id: " + id)
        );
    }

    public List<Client> getAllClients() {
        return clientRepository.findAll();
    }
}
