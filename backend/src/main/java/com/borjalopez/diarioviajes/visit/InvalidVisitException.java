package com.borjalopez.diarioviajes.visit;

import com.borjalopez.diarioviajes.common.BadRequestException;

// Reglas que Bean Validation no cubre porque dependen de varios campos o de la BD (el viaje)
public class InvalidVisitException extends BadRequestException {

	public InvalidVisitException(String field, String message) {
		super(field, message);
	}
}
