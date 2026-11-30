package com.borjalopez.diarioviajes.common;

public abstract class ConflictException extends RuntimeException{
	
	protected ConflictException(String message) {
		super(message);
	}
}
