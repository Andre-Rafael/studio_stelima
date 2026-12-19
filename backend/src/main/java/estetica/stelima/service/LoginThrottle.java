package estetica.stelima.service;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;

import org.springframework.stereotype.Component;

/**
 * Freio contra quem tenta adivinhar a senha: depois de {@value #MAX_FAILURES}
 * erros em 5 minutos, o login fica bloqueado até a janela passar.
 * É global (não por IP) porque só existe um usuário e atrás do proxy o IP
 * não é confiável.
 */
@Component
public class LoginThrottle {

    private static final int MAX_FAILURES = 10;
    private static final Duration WINDOW = Duration.ofMinutes(5);

    private final Deque<Instant> failures = new ArrayDeque<>();

    public synchronized boolean isBlocked() {
        prune();
        return failures.size() >= MAX_FAILURES;
    }

    public synchronized void recordFailure() {
        prune();
        failures.addLast(Instant.now());
    }

    public synchronized void reset() {
        failures.clear();
    }

    private void prune() {
        Instant limit = Instant.now().minus(WINDOW);
        while (!failures.isEmpty() && failures.peekFirst().isBefore(limit)) {
            failures.removeFirst();
        }
    }
}
