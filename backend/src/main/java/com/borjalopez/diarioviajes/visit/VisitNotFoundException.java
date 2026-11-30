package com.borjalopez.diarioviajes.visit;

import com.borjalopez.diarioviajes.common.ResourceNotFoundException;

public class VisitNotFoundException extends ResourceNotFoundException {
	public VisitNotFoundException(Long id) {
		super("Visit not found: " + id);
	}
}
