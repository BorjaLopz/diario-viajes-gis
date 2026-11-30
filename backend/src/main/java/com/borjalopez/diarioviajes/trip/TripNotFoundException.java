package com.borjalopez.diarioviajes.trip;

import com.borjalopez.diarioviajes.common.ResourceNotFoundException;

public class TripNotFoundException extends ResourceNotFoundException {
	public TripNotFoundException(Long id) {
		super("Trip not found: " + id);
	}
}
