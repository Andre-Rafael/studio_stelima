package estetica.stelima.controllers;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import estetica.stelima.model.AppUser;
import estetica.stelima.security.CurrentUser;
import estetica.stelima.service.UserService;

/**
 * Usuarios do painel. So quem ja esta logado chega aqui (SecurityConfig);
 * cada usuario novo comeca com os dados vazios.
 */
@RestController
@RequestMapping("/usuarios")
public class UserController {

    public record UserCreateRequest(String username, String nome, String senha) {}

    public record PasswordChangeRequest(String senhaAtual, String novaSenha) {}

    public record UserListItem(UUID id, String username, String nome, LocalDateTime criadoEm) {
        static UserListItem of(AppUser user) {
            return new UserListItem(user.getId(), user.getUsername(), user.getNome(), user.getCriadoEm());
        }
    }

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    public List<UserListItem> list() {
        return userService.list().stream().map(UserListItem::of).toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public UserListItem create(@RequestBody UserCreateRequest body) {
        return UserListItem.of(userService.create(body.username(), body.nome(), body.senha()));
    }

    @PutMapping("/me/senha")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changeMyPassword(@AuthenticationPrincipal CurrentUser me, @RequestBody PasswordChangeRequest body) {
        userService.changePassword(me.id(), body.senhaAtual(), body.novaSenha());
    }
}
