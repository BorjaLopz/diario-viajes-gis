package com.borjalopez.diarioviajes.trip;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface TripRepository extends JpaRepository<Trip, Long> {

	List<Trip> findAllByOrderByStartDateDesc();
}
