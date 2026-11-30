package com.borjalopez.diarioviajes.photo.storage;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import jakarta.validation.constraints.NotBlank;

@Validated
@ConfigurationProperties(prefix = "app.photos")
public record PhotoStorageProperties(@NotBlank String dir) {
}