package com.borjalopez.diarioviajes.visit;

import java.time.Instant;
import java.time.LocalDate;

import org.hibernate.annotations.CreationTimestamp;

import com.borjalopez.diarioviajes.place.Place;
import com.borjalopez.diarioviajes.trip.Trip;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "visit")
@Getter
@Setter
@NoArgsConstructor
public class Visit {
	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "place_id")
	private Place place;

	// Opcional: null si la visita no forma parte de ningún viaje
	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "trip_id")
	private Trip trip;

	private Short rating;

	private String notes;

	private LocalDate visitDate;

	// Último día de una estancia de varios días; null = un solo día
	private LocalDate endDate;

	@Enumerated(EnumType.STRING)
	private DatePrecision datePrecision;

	@CreationTimestamp
	@Column(updatable = false)
	private Instant createdAt;
}
