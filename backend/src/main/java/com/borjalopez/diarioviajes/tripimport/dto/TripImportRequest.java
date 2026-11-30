package com.borjalopez.diarioviajes.tripimport.dto;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

public record TripImportRequest(
		// Puede estar vacía si todos los destinos son lugares que ya existen
		@NotNull(message = "Falta la lista de lugares nuevos") List<@Valid NewPlace> newPlaces,
		@NotEmpty(message = "No hay viajes que importar") List<@Valid ImportedTrip> trips) {
}
