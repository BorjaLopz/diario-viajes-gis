package com.borjalopez.diarioviajes.tripimport;

import com.borjalopez.diarioviajes.common.BadRequestException;

public class InvalidTripImportException extends BadRequestException {

	public InvalidTripImportException(String message) {
		super(message);
	}
}
