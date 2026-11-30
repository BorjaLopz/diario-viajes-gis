package com.borjalopez.diarioviajes.trip.dto;

import com.borjalopez.diarioviajes.trip.MarkerShape;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

// Edición de un viaje. Las fechas no se editan: salen de la importación
public record TripRequest(
		@NotBlank(message = "El nombre es obligatorio") String name,
		String notes,
		@NotNull(message = "El color es obligatorio") @Pattern(regexp = TripRequest.HEX_COLOR, message = "El color debe ser hexadecimal (#rrggbb)") String color,
		@NotNull(message = "La forma es obligatoria") MarkerShape markerShape) {

	public static final String HEX_COLOR = "^#[0-9a-fA-F]{6}$";
}
