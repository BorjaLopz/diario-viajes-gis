package com.borjalopez.diarioviajes.trip;

import java.util.List;
import java.util.Locale;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.borjalopez.diarioviajes.trip.dto.TripRequest;
import com.borjalopez.diarioviajes.trip.dto.TripResponse;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class TripService {

	private final TripRepository tripRepository;

	// Más recientes primero
	public List<TripResponse> findAll() {
		return tripRepository.findAllByOrderByStartDateDesc().stream()
				.map(this::toResponse)
				.toList();
	}

	@Transactional
	public TripResponse update(Long id, TripRequest request) {
		Trip trip = tripRepository.findById(id).orElseThrow(() -> new TripNotFoundException(id));
		trip.setName(request.name().strip());
		trip.setNotes(request.notes());
		trip.setColor(normalizeColor(request.color()));
		trip.setMarkerShape(request.markerShape());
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
