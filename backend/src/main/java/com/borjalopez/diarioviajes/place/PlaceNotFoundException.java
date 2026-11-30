package com.borjalopez.diarioviajes.place;

import com.borjalopez.diarioviajes.common.ResourceNotFoundException;

public class PlaceNotFoundException extends ResourceNotFoundException {
	public PlaceNotFoundException(Long id) {
		super("Place not found: " + id);
	}
}
