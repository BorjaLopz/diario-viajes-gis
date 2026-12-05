package com.borjalopez.diarioviajes.visit;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.borjalopez.diarioviajes.photo.PhotoService;
import com.borjalopez.diarioviajes.photo.PhotoUrls;
import com.borjalopez.diarioviajes.place.Place;
import com.borjalopez.diarioviajes.place.PlaceNotFoundException;
import com.borjalopez.diarioviajes.place.PlaceRepository;
import com.borjalopez.diarioviajes.trip.Trip;
import com.borjalopez.diarioviajes.trip.TripNotFoundException;
import com.borjalopez.diarioviajes.trip.TripRepository;
import com.borjalopez.diarioviajes.visit.dto.VisitRequest;
import com.borjalopez.diarioviajes.visit.dto.VisitResponse;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class VisitService {

	private final VisitRepository visitRepository;
	private final PlaceRepository placeRepository;
	private final TripRepository tripRepository;
	private final PhotoService photoService;

	public List<VisitResponse> findByPlace(Long placeId) {
		if (!placeRepository.existsById(placeId)) {
			throw new PlaceNotFoundException(placeId);
		}

		return toResponses(visitRepository.findByPlaceIdOrderByVisitDateDesc(placeId));
	}

	// Itinerario de un viaje, del primer al último día
	public List<VisitResponse> findByTrip(Long tripId) {
		if (!tripRepository.existsById(tripId)) {
			throw new TripNotFoundException(tripId);
		}
		return toResponses(visitRepository.findByTripIdOrderByVisitDateAscIdAsc(tripId));
	}

	public VisitResponse findById(Long id) {
		return toResponses(List.of(getVisit(id))).getFirst();
	}

	@Transactional
	public VisitResponse create(Long placeId, VisitRequest request) {
		Place place = placeRepository.findById(placeId)
				.orElseThrow(() -> new PlaceNotFoundException(placeId));
		Visit visit = new Visit();
		visit.setPlace(place);
		applyRequest(visit, request);
		// Una visita recién creada aún no tiene fotos: no hay portada que buscar
		return toResponse(visitRepository.save(visit), null);
	}

	@Transactional
	public VisitResponse update(Long id, VisitRequest request) {
		Visit visit = getVisit(id);
		applyRequest(visit, request);
		return toResponses(List.of(visit)).getFirst();
	}

	@Transactional
	public void delete(Long id) {
		if (!visitRepository.existsById(id)) {
			throw new VisitNotFoundException(id);
		}
		photoService.deleteAllByVisit(id);
		visitRepository.deleteById(id);
	}

	/* METODOS PRIVADOS */

	private Visit getVisit(Long id) {
		return visitRepository.findById(id)
				.orElseThrow(() -> new VisitNotFoundException(id));
	}

	private void applyRequest(Visit visit, VisitRequest request) {
		LocalDate visitDate = normalizeDate(request.visitDate(), request.datePrecision());
		LocalDate endDate = normalizeEndDate(visitDate, request.endDate(), request.datePrecision());
		Trip trip = resolveTrip(request.tripId());
		if (trip != null && !VisitPeriod.of(visitDate, endDate, request.datePrecision())
				.fitsWithin(trip.getStartDate(), trip.getEndDate())) {
			throw new InvalidVisitException("visitDate", "La visita no cae dentro del viaje ("
					+ formatDate(trip.getStartDate()) + " – " + formatDate(trip.getEndDate()) + ")");
		}
		visit.setVisitDate(visitDate);
		visit.setEndDate(endDate);
		visit.setDatePrecision(request.datePrecision());
		visit.setTrip(trip);
		visit.setRating(request.rating());
		visit.setNotes(request.notes());
	}

	/*
	 * El fin de estancia solo tiene sentido con día exacto. Si coincide con el inicio se guarda
	 * null: una visita de un día se representa siempre igual.
	 */
	private LocalDate normalizeEndDate(LocalDate visitDate, LocalDate endDate, DatePrecision precision) {
		if (endDate == null || endDate.equals(visitDate)) {
			return null;
		}
		if (precision != DatePrecision.DAY) {
			throw new InvalidVisitException("endDate", "Una estancia necesita fechas exactas (día)");
		}
		if (endDate.isBefore(visitDate)) {
			throw new InvalidVisitException("endDate", "El fin no puede ser anterior al inicio");
		}
		return endDate;
	}

	private Trip resolveTrip(Long tripId) {
		if (tripId == null) {
			return null;
		}
		return tripRepository.findById(tripId)
				.orElseThrow(() -> new InvalidVisitException("tripId", "El viaje no existe"));
	}

	static String formatDate(LocalDate date) {
		return date.format(DateTimeFormatter.ofPattern("dd/MM/yyyy"));
	}

	private LocalDate normalizeDate(LocalDate date, DatePrecision precision) {
		return switch (precision) {
			case DAY -> date;
			case MONTH -> date.withDayOfMonth(1);
			case YEAR -> date.withDayOfYear(1);
		};
	}

	// Las portadas de todas las visitas salen de una sola consulta (evita N+1)
	private List<VisitResponse> toResponses(List<Visit> visits) {
		Map<Long, Long> coverPhotoIds = photoService.findCoverPhotoIds(
				visits.stream().map(Visit::getId).toList());
		return visits.stream()
				.map(visit -> toResponse(visit, coverPhotoIds.get(visit.getId())))
				.toList();
	}

	// coverPhotoId es null si la visita no tiene fotos
	private VisitResponse toResponse(Visit visit, Long coverPhotoId) {
		return new VisitResponse(
				visit.getId(),
				visit.getPlace().getId(),
				visit.getVisitDate(),
				visit.getEndDate(),
				visit.getDatePrecision(),
				visit.getRating(),
				visit.getNotes(),
				coverPhotoId != null ? PhotoUrls.thumbnail(coverPhotoId) : null,
				coverPhotoId != null ? PhotoUrls.preview(coverPhotoId) : null,
				// getId() de un proxy LAZY no lanza consulta: Hibernate ya conoce el id
				visit.getTrip() != null ? visit.getTrip().getId() : null,
				visit.getCreatedAt());
	}

}
