package com.borjalopez.diarioviajes.visit;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface VisitRepository extends JpaRepository<Visit, Long> {
	List<Visit> findByPlaceIdOrderByVisitDateDesc(Long placeId);
	boolean existsByPlaceId(Long placeId);
	// Itinerario del viaje: en orden cronológico
	List<Visit> findByTripIdOrderByVisitDateAscIdAsc(Long tripId);
}
