package com.borjalopez.diarioviajes.stats.dto;

import java.time.LocalDate;
import java.util.List;

import com.borjalopez.diarioviajes.trip.MarkerShape;

/**
 * Resumen de un año (o de todo el diario si year es null) para el "wrapped".
 * Los campos destacados son null cuando no hay datos para calcularlos.
 */
public record StatsResponse(
		Integer year,
		// Primer año con alguna visita en todo el diario (null si no hay visitas)
		Integer firstYear,
		long placeCount,
		long visitCount,
		long tripCount,
		long photoCount,
		// Lugares visitados por primera vez ese año (0 en el resumen total)
		long newPlaceCount,
		// Países del periodo, del que tiene más lugares al que menos
		List<CountryCount> countries,
		// Países pisados por primera vez ese año (vacía en el resumen total)
		List<String> newCountryCodes,
		// Ida y vuelta desde casa en cada viaje; null si no hay casa guardada
		Double distanceKm,
		PlaceDistance farthestPlace,
		TripSpan longestTrip,
		// Mes con más lugares (solo con año) y año con más lugares (solo en el total)
		PeriodCount busiestMonth,
		PeriodCount busiestYear,
		RatedVisit topRated,
		List<String> photoUrls,
		// Paradas en orden cronológico para dibujar la ruta (sin repetir la misma seguida)
		List<RoutePoint> route) {

	public record CountryCount(String countryCode, long placeCount) {
	}

	public record PlaceDistance(Long placeId, String name, String countryCode, double distanceKm) {
	}

	public record TripSpan(Long tripId, String name, LocalDate startDate, LocalDate endDate, String color,
			MarkerShape markerShape) {
	}

	// period: número de mes (1-12) o año, según el campo
	public record PeriodCount(int period, long placeCount) {
	}

	public record RatedVisit(Long placeId, String name, short rating, LocalDate visitDate) {
	}

	// visitDate y datePrecision: la visita con la que empieza la parada (para "JUN 2026 · México")
	public record RoutePoint(Long placeId, String name, String countryCode, double latitude,
			double longitude, LocalDate visitDate, String datePrecision) {
	}
}
