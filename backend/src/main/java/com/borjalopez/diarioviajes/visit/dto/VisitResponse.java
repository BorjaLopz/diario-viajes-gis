package com.borjalopez.diarioviajes.visit.dto;

import java.time.Instant;
import java.time.LocalDate;

import com.borjalopez.diarioviajes.visit.DatePrecision;

public record VisitResponse(
		Long id,
		Long placeId,
		LocalDate visitDate,
		// Último día de la estancia; null si fue un solo día
		LocalDate endDate,
		DatePrecision datePrecision,
		Short rating,
		String notes,
		// Miniatura de la portada (la marcada o, si no hay, la primera foto); null sin fotos
		String coverThumbnailUrl,
		// La misma portada en grande (2048 px), para la foto principal de la ficha del lugar
		String coverPreviewUrl,
		// Viaje al que pertenece; null si ninguno
		Long tripId,
		Instant createdAt) {

}
