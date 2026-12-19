package estetica.stelima.service;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HashMap;
import java.util.Map;

import org.springframework.stereotype.Component;

/**
 * Freio contra quem tenta adivinhar senhas: depois de {@value #MAX_FAILURES}
 * erros em 5 minutos para o mesmo usuario, o login dele fica bloqueado ate a
 * janela passar. E por usuario (nao por IP) porque atras do proxy o IP nao e
 * confiavel.
 */
@Component
public class LoginThrottle {

    private static final int MAX_FAILURES = 10;
    private static final int MAX_TRACKED = 10_000;
    private static final Duration WINDOW = Duration.ofMinutes(5);

    private final Map<String, Deque<Instant>> failures = new HashMap<>();

    public synchronized boolean isBlocked(String username) {
        Deque<Instant> list = prune(username);
        return list != null && list.size() >= MAX_FAILURES;
    }

    public synchronized void recordFailure(String username) {
        if (failures.size() >= MAX_TRACKED) {
            failures.clear(); // evita crescer sem limite com nomes inventados
        }
        Deque<Instant> list = prune(username);
        if (list == null) {
            list = new ArrayDeque<>();
            failures.put(username, list);
        }
        list.addLast(Instant.now());
    }

    public synchronized void reset(String username) {
        failures.remove(username);
    }

    private Deque<Instant> prune(String username) {
        Deque<Instant> list = failures.get(username);
        if (list == null) {
            return null;
        }
        Instant limit = Instant.now().minus(WINDOW);
        while (!list.isEmpty() && list.peekFirst().isBefore(limit)) {
            list.removeFirst();
        }
        if (list.isEmpty()) {
            failures.remove(username);
            return null;
        }
        return list;
    }
}
