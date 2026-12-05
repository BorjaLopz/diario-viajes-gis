package com.borjalopez.diarioviajes.photo.storage;

import java.io.InputStream;

import org.springframework.core.io.Resource;

public interface PhotoStorage {
	// Guarda con un nombre nuevo (generado) y devuelve su ruta relativa
	String save(InputStream content, String extension);

	// Guarda en una ruta concreta, sustituyendo lo que hubiera
	void saveAt(String relativePath, InputStream content);

	boolean exists(String relativePath);

	Resource load(String relativePath);

	void delete(String relativePath);

}
