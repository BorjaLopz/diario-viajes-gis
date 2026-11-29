package com.borjalopez.diarioviajes.visit.dto;

import java.time.Instant;
import java.time.LocalDate;

import com.borjalopez.diarioviajes.visit.DatePrecision;

public record VisitResponse(
		Long id,
		Long placeId,
		LocalDate visitDate,
		DatePrecision datePrecision,
		Short rating,
		String notes,
		Instant createdAt) {

}
