package com.borjalopez.diarioviajes.place;

import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.borjalopez.diarioviajes.common.GeometryUtils;
import com.borjalopez.diarioviajes.photo.PhotoUrls;
import com.borjalopez.diarioviajes.place.dto.PlaceRequest;
import com.borjalopez.diarioviajes.place.dto.PlaceResponse;
import com.borjalopez.diarioviajes.place.dto.YearCoverResponse;
import com.borjalopez.diarioviajes.visit.VisitRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PlaceService {
	private final PlaceRepository placeRepository;

	private final VisitRepository visitRepository;

	public List<PlaceResponse> findAll() {
		return toResponses(placeRepository.findAll());
	}

	public PlaceResponse findById(Long id) {
		Place place = placeRepository.findById(id).orElseThrow(() -> new PlaceNotFoundException(id));
		return toResponses(List.of(place)).getFirst();
	}

	/* METODOS PUBLICOS */

	@Transactional
	public PlaceResponse create(PlaceRequest request) {
		Place place = new Place();
		applyRequest(place, request);
		Place saved = placeRepository.save(place);
		// Un lugar recién creado no tiene visitas: no hace falta consultar el resumen
		return toResponse(saved, null, List.of(), List.of(), List.of());
	}

	@Transactional
	public PlaceResponse update(Long id, PlaceRequest request) {
		Place place = placeRepository.findById(id).orElseThrow(() -> new PlaceNotFoundException(id));
		applyRequest(place, request);
		return toResponses(List.of(place)).getFirst();
	}

	@Transactional
	public void delete(Long id) {
		if (!placeRepository.existsById(id)) {
			throw new PlaceNotFoundException(id);
		}

		if (visitRepository.existsByPlaceId(id)) {
			throw new PlaceHasVisitsException(id);
		}
		placeRepository.deleteById(id);

	}

	/* METODOS PRIVADOS */

	// El resumen de visitas de todos los lugares sale de una sola consulta (evita N+1)
	private List<PlaceResponse> toResponses(List<Place> places) {
		if (places.isEmpty()) {
			return List.of();
		}
		List<Long> ids = places.stream().map(Place::getId).toList();
		Map<Long, PlaceSummary> summaries = placeRepository
				.findSummaries(ids)
				.stream()
				.collect(Collectors.toMap(PlaceSummary::getPlaceId, Function.identity()));
		// groupingBy conserva el orden de la consulta dentro de cada lugar (más reciente primero)
		Map<Long, List<Long>> tripIds = placeRepository.findTrips(ids).stream()
				.collect(Collectors.groupingBy(PlaceTrip::getPlaceId,
						Collectors.mapping(PlaceTrip::getTripId, Collectors.toList())));
		Map<Long, List<Integer>> visitYears = placeRepository.findVisitYears(ids).stream()
				.collect(Collectors.groupingBy(PlaceYear::getPlaceId,
						Collectors.mapping(PlaceYear::getYear, Collectors.toList())));
		Map<Long, List<YearCoverResponse>> yearCovers = placeRepository.findYearCovers(ids).stream()
				.collect(Collectors.groupingBy(PlaceYearCover::getPlaceId,
						Collectors.mapping(cover -> new YearCoverResponse(cover.getYear(),
								PhotoUrls.thumbnail(cover.getPhotoId())), Collectors.toList())));
		return places.stream()
				.map(place -> toResponse(place, summaries.get(place.getId()),
						tripIds.getOrDefault(place.getId(), List.of()),
						visitYears.getOrDefault(place.getId(), List.of()),
						yearCovers.getOrDefault(place.getId(), List.of())))
				.toList();
	}

	// summary es null si el lugar no tiene visitas
	private PlaceResponse toResponse(Place place, PlaceSummary summary, List<Long> tripIds,
			List<Integer> visitYears, List<YearCoverResponse> yearCovers) {
		Long coverPhotoId = summary != null ? summary.getCoverPhotoId() : null;
		return new PlaceResponse(
				place.getId(),
				place.getName(),
				place.getCity(),
				place.getCountryCode(),
				place.getGeom().getY(),
				place.getGeom().getX(),
				place.isFavorite(),
				place.isWishlist(),
				place.getNotes(),
				summary != null ? summary.getVisitCount() : 0,
				summary != null ? LocalDate.parse(summary.getFirstVisitDate()) : null,
				coverPhotoId != null ? PhotoUrls.thumbnail(coverPhotoId) : null,
				summary != null ? summary.getCoverYear() : null,
				tripIds,
				visitYears,
				yearCovers,
				place.getCreatedAt());
	}

	// Para otros servicios que crean lugares (p. ej. la importación de viajes): misma
	// normalización que el alta normal. Devuelve la entidad sin guardar
	public Place newPlace(PlaceRequest request) {
		Place place = new Place();
		applyRequest(place, request);
		return place;
	}

	private void applyRequest(Place place, PlaceRequest request) {
		place.setName(request.name());
		place.setCity(request.city());
		place.setCountryCode(request.countryCode().toUpperCase(Locale.ROOT));
		place.setGeom(GeometryUtils.createPoint(request.latitude(), request.longitude()));
		place.setFavorite(request.favorite());
		place.setWishlist(request.wishlist());
		place.setNotes(request.notes());
	}

}
