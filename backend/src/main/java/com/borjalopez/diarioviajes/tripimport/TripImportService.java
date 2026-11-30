package com.borjalopez.diarioviajes.tripimport;

import java.util.HashMap;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.borjalopez.diarioviajes.place.Place;
import com.borjalopez.diarioviajes.place.PlaceNotFoundException;
import com.borjalopez.diarioviajes.place.PlaceRepository;
import com.borjalopez.diarioviajes.place.PlaceService;
import com.borjalopez.diarioviajes.trip.Trip;
import com.borjalopez.diarioviajes.trip.TripRepository;
import com.borjalopez.diarioviajes.trip.TripService;
import com.borjalopez.diarioviajes.tripimport.dto.ImportedDestination;
import com.borjalopez.diarioviajes.tripimport.dto.ImportedTrip;
import com.borjalopez.diarioviajes.tripimport.dto.NewPlace;
import com.borjalopez.diarioviajes.tripimport.dto.TripImportRequest;
import com.borjalopez.diarioviajes.tripimport.dto.TripImportResponse;
import com.borjalopez.diarioviajes.visit.DatePrecision;
import com.borjalopez.diarioviajes.visit.Visit;
import com.borjalopez.diarioviajes.visit.VisitRepository;

import lombok.RequiredArgsConstructor;

/*
 * Importación de viajes (p. ej. desde la Cronología de Google Maps, que se procesa en el
 * navegador). Todo en una transacción: si algo falla, no se guarda nada a medias.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class TripImportService {

	private final TripRepository tripRepository;
	private final PlaceRepository placeRepository;
	private final VisitRepository visitRepository;
	private final PlaceService placeService;

	@Transactional
	public TripImportResponse importTrips(TripImportRequest request) {
		// Primero los lugares nuevos, para que los destinos puedan apuntar a ellos por su clave
		Map<String, Place> newPlacesByKey = new HashMap<>();
		for (NewPlace newPlace : request.newPlaces()) {
			Place place = placeRepository.save(placeService.newPlace(newPlace.place()));
			if (newPlacesByKey.put(newPlace.key(), place) != null) {
				throw new InvalidTripImportException("Clave de lugar repetida: " + newPlace.key());
			}
		}

		int visitsCreated = 0;
		for (ImportedTrip importedTrip : request.trips()) {
			Trip trip = createTrip(importedTrip);
			for (ImportedDestination destination : importedTrip.destinations()) {
				Visit visit = new Visit();
				visit.setPlace(resolvePlace(destination, newPlacesByKey));
				visit.setTrip(trip);
				visit.setVisitDate(destination.visitDate());
				// La Cronología da el día exacto
				visit.setDatePrecision(DatePrecision.DAY);
				visitRepository.save(visit);
				visitsCreated++;
			}
		}
		return new TripImportResponse(request.trips().size(), newPlacesByKey.size(), visitsCreated);
	}

	/* METODOS PRIVADOS */

	private Trip createTrip(ImportedTrip importedTrip) {
		if (importedTrip.endDate().isBefore(importedTrip.startDate())) {
			throw new InvalidTripImportException(
					"El viaje \"" + importedTrip.name() + "\" termina antes de empezar");
		}
		Trip trip = new Trip();
		trip.setName(importedTrip.name().strip());
		trip.setStartDate(importedTrip.startDate());
		trip.setEndDate(importedTrip.endDate());
		trip.setColor(TripService.normalizeColor(importedTrip.color()));
		trip.setMarkerShape(importedTrip.markerShape());
		return tripRepository.save(trip);
	}

	private Place resolvePlace(ImportedDestination destination, Map<String, Place> newPlacesByKey) {
		boolean hasExisting = destination.existingPlaceId() != null;
		boolean hasNew = destination.newPlaceKey() != null;
		if (hasExisting == hasNew) {
			throw new InvalidTripImportException(
					"Cada destino debe indicar un lugar existente o uno nuevo, no ambos");
		}
		if (hasExisting) {
			return placeRepository.findById(destination.existingPlaceId())
					.orElseThrow(() -> new PlaceNotFoundException(destination.existingPlaceId()));
		}
		Place place = newPlacesByKey.get(destination.newPlaceKey());
		if (place == null) {
			throw new InvalidTripImportException("Lugar nuevo desconocido: " + destination.newPlaceKey());
		}
		return place;
	}
}
