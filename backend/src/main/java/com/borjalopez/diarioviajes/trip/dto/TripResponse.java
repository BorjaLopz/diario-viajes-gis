package com.borjalopez.diarioviajes.trip.dto;

import java.time.Instant;
import java.time.LocalDate;

import com.borjalopez.diarioviajes.trip.MarkerShape;

public record TripResponse(
		Long id,
		String name,
		LocalDate startDate,
		LocalDate endDate,
		String notes,
		String color,
		MarkerShape markerShape,
		Instant createdAt) {
}
