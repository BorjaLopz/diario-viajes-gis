package com.borjalopez.diarioviajes.auth;

public class TooManyLoginAttemptsException extends RuntimeException {

	public TooManyLoginAttemptsException(long minutes) {
		super("Demasiados intentos fallidos. Vuelve a probar en " + minutes + " minutos.");
	}
}
