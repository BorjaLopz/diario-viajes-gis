package com.borjalopez.diarioviajes.place.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record PlaceRequest(
        @NotBlank(message = "El nombre es obligatorio") String name,
        String city,
        @NotBlank(message = "El país es obligatorio") @Size(min = 2, max = 2, message = "El país debe ser un código ISO de 2 letras") String countryCode,
        @NotNull(message = "La latitud es obligatoria") @DecimalMin(value = "-90", message = "La latitud debe estar entre -90 y 90") @DecimalMax(value = "90", message = "La latitud debe estar entre -90 y 90") Double latitude,
        @NotNull(message = "La longitud es obligatoria") @DecimalMin(value = "-180", message = "La longitud debe estar entre -180 y 180") @DecimalMax(value = "180", message = "La longitud debe estar entre -180 y 180") Double longitude,
        boolean favorite,
        boolean wishlist,
        String notes) {
}