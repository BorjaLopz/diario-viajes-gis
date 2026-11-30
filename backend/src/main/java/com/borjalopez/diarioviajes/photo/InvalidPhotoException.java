package com.borjalopez.diarioviajes.photo;

import com.borjalopez.diarioviajes.common.BadRequestException;

public class InvalidPhotoException extends BadRequestException {

	public InvalidPhotoException(String message) {
		super(message);
	}
}