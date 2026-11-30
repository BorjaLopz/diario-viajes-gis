package com.borjalopez.diarioviajes.place;

import java.util.List;
import java.util.Locale;

import org.locationtech.jts.geom.Coordinate;
import org.locationtech.jts.geom.GeometryFactory;
import org.locationtech.jts.geom.PrecisionModel;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.borjalopez.diarioviajes.place.dto.PlaceRequest;
import com.borjalopez.diarioviajes.place.dto.PlaceResponse;
import com.borjalopez.diarioviajes.visit.VisitRepository;

import org.locationtech.jts.geom.Point;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PlaceService {
	private static final GeometryFactory GEOMETRY_FACTORY = new GeometryFactory(new PrecisionModel(), 4326);

	private final PlaceRepository placeRepository;

	private final VisitRepository visitRepository;

	public List<PlaceResponse> findAll() {
		return placeRepository.findAll().stream().map(this::toResponse).toList();
	}

	public PlaceResponse findById(Long id) {
		Place place = placeRepository.findById(id).orElseThrow(() -> new PlaceNotFoundException(id));
		return toResponse(place);
	}

	/* METODOS PUBLICOS */

	@Transactional
	public PlaceResponse create(PlaceRequest request) {
		Place place = new Place();
		applyRequest(place, request);
		Place saved = placeRepository.save(place);
		return toResponse(saved);
	}

	@Transactional
	public PlaceResponse update(Long id, PlaceRequest request) {
		Place place = placeRepository.findById(id).orElseThrow(() -> new PlaceNotFoundException(id));
		applyRequest(place, request);
		return toResponse(place);
	}

	@Transactional
	public void delete(Long id) {
		if (!placeRepository.existsById(id)) {
			throw new PlaceNotFoundException(id);
		}

		if(visitRepository.existsByPlaceId(id)) {
			throw new PlaceHasVisitsException(id);
		}
		placeRepository.deleteById(id);

	}

	/* METODOS PRIVADOS */

	private PlaceResponse toResponse(Place place) {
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
				place.getCreatedAt());
	}

	private void applyRequest(Place place, PlaceRequest request) {
		place.setName(request.name());
		place.setCity(request.city());
		place.setCountryCode(request.countryCode().toUpperCase(Locale.ROOT));
		place.setGeom(toPoint(request.latitude(), request.longitude()));
		place.setFavorite(request.favorite());
		place.setWishlist(request.wishlist());
		place.setNotes(request.notes());
	}

	private Point toPoint(double latitude, double longitude) {
		return GEOMETRY_FACTORY.createPoint(new Coordinate(longitude, latitude));
	}
}
