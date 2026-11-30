package com.borjalopez.diarioviajes.stats;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.borjalopez.diarioviajes.home.HomeService;
import com.borjalopez.diarioviajes.photo.PhotoUrls;
import com.borjalopez.diarioviajes.stats.dto.StatsResponse;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class StatsService {
	private static final int GALLERY_SIZE = 12;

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
				photoUrls);
	}
}
