package com.borjalopez.diarioviajes.place.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record PlaceResponse(
		Long id,
		String name,
		String city,
		String countryCode,
		double latitude,
		double longitude,
		boolean favorite,
		boolean wishlist,
		String notes,
		// Para el mapa: número de visitas y portada de la visita más reciente con fotos
		long visitCount,
		// Primera visita; si es futura, el lugar aún no se ha visitado (chincheta discontinua)
		LocalDate firstVisitDate,
		String coverThumbnailUrl,
		Integer coverYear,
		// Viajes en los que se visitó, del más reciente al más antiguo (vacía si ninguno)
		List<Long> tripIds,
		// Años con alguna visita, de menor a mayor (vacía si ninguna)
		List<Integer> visitYears,
		// Portada de cada año con fotos, de menor a mayor (vacía si ninguna)
		List<YearCoverResponse> yearCovers,
		Instant createdAt) {

}
