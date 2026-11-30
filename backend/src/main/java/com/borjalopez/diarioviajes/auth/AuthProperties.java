package com.borjalopez.diarioviajes.auth;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import jakarta.validation.constraints.NotBlank;

/**
 * Credenciales del único usuario de la aplicación. Llegan por variables de entorno
 * ({@code APP_USERNAME} y {@code APP_PASSWORD}), nunca escritas en el código. Si falta
 * alguna, la aplicación no arranca.
 */
@Validated
@ConfigurationProperties(prefix = "app.auth")
public record AuthProperties(@NotBlank String username, @NotBlank String password) {
}
