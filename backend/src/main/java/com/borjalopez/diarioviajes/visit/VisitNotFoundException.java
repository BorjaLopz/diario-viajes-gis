package com.borjalopez.diarioviajes.visit;

import org.springframework.web.bind.annotation.ResponseStatus;

import org.springframework.http.HttpStatus;

@ResponseStatus(HttpStatus.NOT_FOUND)
public class VisitNotFoundException extends RuntimeException {
	public VisitNotFoundException(Long id) {
		super("Visit not found: " + id);
	}
}
