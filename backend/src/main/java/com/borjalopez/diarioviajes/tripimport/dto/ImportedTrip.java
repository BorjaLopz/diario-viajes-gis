package com.borjalopez.diarioviajes.tripimport.dto;

import java.time.LocalDate;
import java.util.List;

import com.borjalopez.diarioviajes.trip.MarkerShape;
import com.borjalopez.diarioviajes.trip.dto.TripRequest;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record ImportedTrip(
		@NotBlank(message = "El nombre del viaje es obligatorio") String name,
		@NotNull(message = "La fecha de inicio es obligatoria") LocalDate startDate,
		@NotNull(message = "La fecha de fin es obligatoria") LocalDate endDate,
		// El cliente reparte colores y formas para que cada viaje se distinga desde el principio
		@NotNull(message = "El color es obligatorio") @Pattern(regexp = TripRequest.HEX_COLOR, message = "El color debe ser hexadecimal (#rrggbb)") String color,
		@NotNull(message = "La forma es obligatoria") MarkerShape markerShape,
		@NotEmpty(message = "El viaje necesita al menos un destino") List<@Valid ImportedDestination> destinations) {
}
