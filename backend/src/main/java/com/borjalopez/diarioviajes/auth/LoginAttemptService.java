package com.borjalopez.diarioviajes.auth;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;

import org.springframework.stereotype.Service;

/**
 * Frena los ataques de fuerza bruta contra el login: tras {@value #MAX_FAILURES} fallos
 * seguidos, el login queda bloqueado {@link #LOCK_DURATION}.
 *
 * <p>
 * Hay un solo usuario, así que el contador es global (no por IP: detrás del proxy de
 * Netlify y de Tailscale la IP de origen no es fiable). La contrapartida es que un atacante
 * también te bloquea a ti durante ese rato, pero no puede acertar la contraseña.
 * </p>
 */
@Service
public class LoginAttemptService {

	static final int MAX_FAILURES = 5;
	static final Duration LOCK_DURATION = Duration.ofMinutes(15);

	private final Clock clock = Clock.systemUTC();
	private int failures;
	private Instant lockedUntil = Instant.MIN;

	public synchronized void checkNotLocked() {
		if (clock.instant().isBefore(lockedUntil)) {
			throw new TooManyLoginAttemptsException(LOCK_DURATION.toMinutes());
		}
	}

	public synchronized void loginFailed() {
		failures++;
		if (failures >= MAX_FAILURES) {
			lockedUntil = clock.instant().plus(LOCK_DURATION);
			failures = 0;
		}
	}

	public synchronized void loginSucceeded() {
		failures = 0;
	}
}
