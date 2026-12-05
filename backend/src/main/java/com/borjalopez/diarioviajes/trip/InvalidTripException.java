package com.borjalopez.diarioviajes.trip;

import com.borjalopez.diarioviajes.common.BadRequestException;

public class InvalidTripException extends BadRequestException {

	public InvalidTripException(String field, String message) {
		super(field, message);
	}
}
