package com.borjalopez.diarioviajes.place.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record PlaceRequest(
                @NotBlank String name,
                String city,
                @NotBlank @Size(min = 2, max = 2) String countryCode,
                @NotNull @DecimalMin("-90") @DecimalMax("90") Double latitude,
                @NotNull @DecimalMin("-180") @DecimalMax("180") Double longitude,
                boolean favorite,
                boolean wishlist,
                String notes) {
}
