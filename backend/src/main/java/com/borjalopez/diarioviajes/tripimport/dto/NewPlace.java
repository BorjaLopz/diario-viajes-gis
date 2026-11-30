package com.borjalopez.diarioviajes.tripimport.dto;

import com.borjalopez.diarioviajes.place.dto.PlaceRequest;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

/*
 * Lugar que se crea en la importación. La clave la inventa el cliente y solo sirve para que
 * varios destinos (de uno o varios viajes) apunten al mismo lugar sin duplicarlo.
 */
public record NewPlace(
		@NotBlank(message = "La clave del lugar es obligatoria") String key,
		@NotNull(message = "Faltan los datos del lugar") @Valid PlaceRequest place) {
}
