package com.borjalopez.diarioviajes.trip.dto;

import java.time.LocalDate;

import com.borjalopez.diarioviajes.trip.MarkerShape;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

// Alta y edición de un viaje. Las fechas pueden ser futuras: un viaje se puede crear antes de salir
public record TripRequest(
		@NotBlank(message = "El nombre es obligatorio") String name,
		@NotNull(message = "La fecha de inicio es obligatoria") LocalDate startDate,
		@NotNull(message = "La fecha de fin es obligatoria") LocalDate endDate,
		String notes,
		@NotNull(message = "El color es obligatorio") @Pattern(regexp = TripRequest.HEX_COLOR, message = "El color debe ser hexadecimal (#rrggbb)") String color,
		@NotNull(message = "La forma es obligatoria") MarkerShape markerShape) {

	public static final String HEX_COLOR = "^#[0-9a-fA-F]{6}$";
}
