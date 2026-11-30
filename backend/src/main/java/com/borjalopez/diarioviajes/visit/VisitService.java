package com.borjalopez.diarioviajes.visit;

import java.time.LocalDate;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.borjalopez.diarioviajes.photo.PhotoService;
import com.borjalopez.diarioviajes.place.Place;
import com.borjalopez.diarioviajes.place.PlaceNotFoundException;
import com.borjalopez.diarioviajes.place.PlaceRepository;
import com.borjalopez.diarioviajes.visit.dto.VisitRequest;
import com.borjalopez.diarioviajes.visit.dto.VisitResponse;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class VisitService {

	private final VisitRepository visitRepository;
	private final PlaceRepository placeRepository;
	private final PhotoService photoService;

	public List<VisitResponse> findByPlace(Long placeId) {
		if (!placeRepository.existsById(placeId)) {
			throw new PlaceNotFoundException(placeId);
		}

		return visitRepository.findByPlaceIdOrderByVisitDateDesc(placeId).stream().map(this::toResponse).toList();
	}

	public VisitResponse findById(Long id) {
		return toResponse(getVisit(id));
	}

	@Transactional
	public VisitResponse create(Long placeId, VisitRequest request) {
		Place place = placeRepository.findById(placeId)
				.orElseThrow(() -> new PlaceNotFoundException(placeId));
		Visit visit = new Visit();
		visit.setPlace(place);
		applyRequest(visit, request);
		return toResponse(visitRepository.save(visit));
	}

	@Transactional
	public VisitResponse update(Long id, VisitRequest request) {
		Visit visit = getVisit(id);
		applyRequest(visit, request);
		return toResponse(visit);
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
		visit.setVisitDate(normalizeDate(request.visitDate(), request.datePrecision()));
		visit.setDatePrecision(request.datePrecision());
		visit.setRating(request.rating());
		visit.setNotes(request.notes());
	}

	private LocalDate normalizeDate(LocalDate date, DatePrecision precision) {
		return switch (precision) {
			case DAY -> date;
			case MONTH -> date.withDayOfMonth(1);
			case YEAR -> date.withDayOfYear(1);
		};
	}

	private VisitResponse toResponse(Visit visit) {
		return new VisitResponse(
				visit.getId(),
				visit.getPlace().getId(),
				visit.getVisitDate(),
				visit.getDatePrecision(),
				visit.getRating(),
				visit.getNotes(),
				visit.getCreatedAt());
	}

}
