package com.borjalopez.diarioviajes.place;

import org.springframework.web.bind.annotation.ResponseStatus;

import org.springframework.http.HttpStatus;

@ResponseStatus(HttpStatus.NOT_FOUND)
public class PlaceNotFoundException extends RuntimeException {
	public PlaceNotFoundException(Long id) {
		super("Place not found: " + id);
	}
}
