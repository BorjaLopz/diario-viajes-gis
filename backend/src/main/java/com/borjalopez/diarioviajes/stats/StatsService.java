package com.borjalopez.diarioviajes.stats;

import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.borjalopez.diarioviajes.home.HomeService;
import com.borjalopez.diarioviajes.photo.PhotoUrls;
import com.borjalopez.diarioviajes.stats.dto.StatsResponse;
import com.borjalopez.diarioviajes.stats.dto.StatsResponse.RoutePoint;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class StatsService {
	private static final int GALLERY_SIZE = 12;
	// Con más paradas la línea no se distingue mejor y la respuesta crece: se toma una muestra
	private static final int MAX_ROUTE_POINTS = 400;

	private final StatsRepository statsRepository;

	private final HomeService homeService;

	// year null = resumen de todo el diario
	public StatsResponse find(Integer year) {
		StatsRepository.Totals totals = statsRepository.totals(year);
		boolean hasHome = homeService.exists();
		boolean isYear = year != null;
		List<String> photoUrls = statsRepository.galleryPhotoIds(year, GALLERY_SIZE).stream()
				.map(PhotoUrls::thumbnail)
				.toList();

		return new StatsResponse(
				year,
				statsRepository.firstYear(),
				totals.placeCount(),
				totals.visitCount(),
				totals.tripCount(),
				statsRepository.photoCount(year),
				isYear ? statsRepository.newPlaceCount(year) : 0,
				statsRepository.countries(year),
				isYear ? statsRepository.newCountryCodes(year) : List.of(),
				hasHome ? statsRepository.distanceKm(year) : null,
				hasHome ? statsRepository.farthestPlace(year) : null,
				statsRepository.longestTrip(year),
				isYear ? statsRepository.busiestMonth(year) : null,
				isYear ? null : statsRepository.busiestYear(),
				statsRepository.topRated(year),
				photoUrls,
				route(year));
	}

	// Volver al mismo lugar en días seguidos (o varias visitas el mismo día) es una sola parada
	private List<RoutePoint> route(Integer year) {
		List<RoutePoint> stops = new ArrayList<>();
		for (RoutePoint point : statsRepository.routePoints(year)) {
			if (stops.isEmpty() || !stops.getLast().placeId().equals(point.placeId())) {
				stops.add(point);
			}
		}
		if (stops.size() <= MAX_ROUTE_POINTS) {
			return stops;
		}
		// Muestra repartida a lo largo del tiempo, conservando la primera y la última parada
		List<RoutePoint> sample = new ArrayList<>(MAX_ROUTE_POINTS);
		double step = (stops.size() - 1) / (double) (MAX_ROUTE_POINTS - 1);
		for (int i = 0; i < MAX_ROUTE_POINTS; i++) {
			sample.add(stops.get((int) Math.round(i * step)));
		}
		return sample;
	}
}
