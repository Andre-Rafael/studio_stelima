package estetica.stelima.controllers;


import java.util.List;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import estetica.stelima.dto.request.ClientRequestDTO;
import estetica.stelima.dto.response.ClientResponseDTO;
import estetica.stelima.model.Client;
import estetica.stelima.service.ClientService;

@RestController
@RequestMapping("/client")
public class ClientController {

    @Autowired
    ClientService clientService;

    @PostMapping()
    public ResponseEntity<String> createClient(@RequestBody ClientRequestDTO request) {
        clientService.createClient(request.toEntity());
        return ResponseEntity.ok("Client created successfully");
    }

    @GetMapping()
    public List<ClientResponseDTO> getAllClients() {
        return clientService.getAllClients()
                .stream()
                .map(ClientResponseDTO::fromEntity)
                .toList();
    }

    @GetMapping("/{id}")
    public ClientResponseDTO getClientById(@PathVariable("id") UUID id) {
        return ClientResponseDTO.fromEntity(clientService.getClientById(id));
    }

    @PutMapping("/{id}")
    public ClientResponseDTO updateClient(@PathVariable("id") UUID id, @RequestBody ClientRequestDTO request) {
        Client client = request.toEntity();
        client.setId(id);
        return ClientResponseDTO.fromEntity(clientService.updateClient(client));
    }

    @DeleteMapping("/{id}")
    public void deleteClient(@PathVariable("id") UUID id) {
        clientService.deleteClient(id);
    }
}
