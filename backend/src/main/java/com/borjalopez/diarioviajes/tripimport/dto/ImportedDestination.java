package com.borjalopez.diarioviajes.tripimport.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;

/*
 * Un destino del viaje: o se añade la visita a un lugar que ya existe (existingPlaceId)
 * o a uno de los lugares nuevos de la importación (newPlaceKey). Exactamente uno de los dos;
 * lo comprueba el servicio.
 */
public record ImportedDestination(
		Long existingPlaceId,
		String newPlaceKey,
		@NotNull(message = "La fecha es obligatoria") @PastOrPresent(message = "La fecha no puede ser futura") LocalDate visitDate) {
}
