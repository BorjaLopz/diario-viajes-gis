package com.borjalopez.diarioviajes.trip;

import java.time.LocalDate;
import java.util.List;
import java.util.Locale;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.borjalopez.diarioviajes.trip.dto.TripRequest;
import com.borjalopez.diarioviajes.trip.dto.TripResponse;
import com.borjalopez.diarioviajes.visit.Visit;
import com.borjalopez.diarioviajes.visit.VisitPeriod;
import com.borjalopez.diarioviajes.visit.VisitRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class TripService {

	private final TripRepository tripRepository;
	private final VisitRepository visitRepository;

	// Más recientes primero
	public List<TripResponse> findAll() {
		return tripRepository.findAllByOrderByStartDateDesc().stream()
				.map(this::toResponse)
				.toList();
	}

	@Transactional
	public TripResponse create(TripRequest request) {
		Trip trip = new Trip();
		applyRequest(trip, request);
		return toResponse(tripRepository.save(trip));
	}

	@Transactional
	public TripResponse update(Long id, TripRequest request) {
		Trip trip = tripRepository.findById(id).orElseThrow(() -> new TripNotFoundException(id));
		checkVisitsFit(id, request.startDate(), request.endDate());
		applyRequest(trip, request);
		return toResponse(trip);
	}

	// Las visitas no se borran: la clave foránea (ON DELETE SET NULL) las deja sin viaje
	@Transactional
	public void delete(Long id) {
		if (!tripRepository.existsById(id)) {
			throw new TripNotFoundException(id);
		}
		tripRepository.deleteById(id);
	}

	// Para la importación: la BD solo admite el color en minúsculas
	public static String normalizeColor(String color) {
		return color.toLowerCase(Locale.ROOT);
	}

	/* METODOS PRIVADOS */

	private void applyRequest(Trip trip, TripRequest request) {
		if (request.endDate().isBefore(request.startDate())) {
			throw new InvalidTripException("endDate", "El viaje no puede terminar antes de empezar");
		}
		trip.setName(request.name().strip());
		trip.setStartDate(request.startDate());
		trip.setEndDate(request.endDate());
		trip.setNotes(request.notes());
		trip.setColor(normalizeColor(request.color()));
		trip.setMarkerShape(request.markerShape());
	}

	/*
	 * Al acortar un viaje, ninguna de sus visitas puede quedar fuera. Se avisa en el campo de la
	 * fecha que la deja fuera, en vez de sacar la visita del viaje sin preguntar.
	 */
	private void checkVisitsFit(Long tripId, LocalDate startDate, LocalDate endDate) {
		List<Visit> outside = visitRepository.findByTripIdOrderByVisitDateAscIdAsc(tripId).stream()
				.filter(visit -> !VisitPeriod.of(visit).fitsWithin(startDate, endDate))
				.toList();
		if (outside.isEmpty()) {
			return;
		}
		boolean beforeStart = outside.stream()
				.anyMatch(visit -> VisitPeriod.of(visit).start().isBefore(startDate));
		String message = outside.size() == 1
				? "Hay una visita del viaje fuera de estas fechas"
				: "Hay " + outside.size() + " visitas del viaje fuera de estas fechas";
		throw new InvalidTripException(beforeStart ? "startDate" : "endDate", message);
	}

	private TripResponse toResponse(Trip trip) {
		return new TripResponse(
				trip.getId(),
				trip.getName(),
				trip.getStartDate(),
				trip.getEndDate(),
				trip.getNotes(),
				trip.getColor(),
				trip.getMarkerShape(),
				trip.getCreatedAt());
	}
}
