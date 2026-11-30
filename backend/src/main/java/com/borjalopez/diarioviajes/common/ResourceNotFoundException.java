package com.borjalopez.diarioviajes.common;

public abstract class ResourceNotFoundException extends RuntimeException {
	protected ResourceNotFoundException(String message) {
		super(message);
	}
}
