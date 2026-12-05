package com.borjalopez.diarioviajes.common;

import java.util.Optional;

public abstract class BadRequestException extends RuntimeException {

	// Campo del formulario al que se refiere el error (para marcarlo en el front); puede no haberlo
	private final String field;

	protected BadRequestException(String message) {
		this(null, message);
	}

	protected BadRequestException(String field, String message) {
		super(message);
		this.field = field;
	}

	public Optional<String> getField() {
		return Optional.ofNullable(field);
	}
}
