package com.borjalopez.diarioviajes.auth;

import java.util.Set;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;

/**
 * Datos de WebAuthn para las passkeys (entrar con huella o cara).
 *
 * <ul>
 * <li>{@code rpId}: el dominio al que queda ligada cada passkey (sin https:// ni puerto). En
 * producción, el de Netlify: el navegador solo usa la passkey en ese dominio, así que una web
 * falsa no puede pedirla.</li>
 * <li>{@code allowedOrigins}: orígenes completos desde los que se acepta el login
 * (https://dominio). El backend lo comprueba en la firma que manda el navegador.</li>
 * </ul>
 * En producción llegan por variables de entorno ({@code PASSKEY_RP_ID} y
 * {@code PASSKEY_ALLOWED_ORIGINS}); si faltan, no arranca.
 */
@Validated
@ConfigurationProperties(prefix = "app.auth.passkeys")
public record PasskeyProperties(@NotBlank String rpId, @NotEmpty Set<String> allowedOrigins) {
}
