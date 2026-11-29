package com.borjalopez.diarioviajes.place.dto;

import java.time.Instant;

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
		Instant createdAt) {

}
