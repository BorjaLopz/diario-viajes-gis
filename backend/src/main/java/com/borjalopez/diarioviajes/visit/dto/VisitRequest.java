package com.borjalopez.diarioviajes.visit.dto;

import java.time.LocalDate;

import com.borjalopez.diarioviajes.visit.DatePrecision;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record VisitRequest(
		@NotNull LocalDate visitDate,
		@NotNull DatePrecision datePrecision,
		@Min(1) @Max(5) Short rating,
		String notes) {
}
