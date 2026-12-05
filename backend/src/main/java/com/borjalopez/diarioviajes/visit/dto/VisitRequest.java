package com.borjalopez.diarioviajes.visit.dto;

import java.time.LocalDate;

import com.borjalopez.diarioviajes.visit.DatePrecision;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;

public record VisitRequest(
		@NotNull(message = "La fecha es obligatoria") @PastOrPresent(message = "La fecha no puede ser futura") LocalDate visitDate,
		// Último día de una estancia; null = visita de un día. Puede ser futura (estás allí ahora)
		LocalDate endDate,
		@NotNull(message = "La precisión de la fecha es obligatoria") DatePrecision datePrecision,
		@Min(value = 1, message = "La valoración debe estar entre 1 y 5") @Max(value = 5, message = "La valoración debe estar entre 1 y 5") Short rating,
		String notes,
		// Viaje al que pertenece; null = ninguno
		Long tripId) {
}
