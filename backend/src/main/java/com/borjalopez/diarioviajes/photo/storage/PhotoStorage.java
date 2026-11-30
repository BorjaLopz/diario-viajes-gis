package com.borjalopez.diarioviajes.photo.storage;

import java.io.InputStream;

import org.springframework.core.io.Resource;

public interface PhotoStorage {
	String save(InputStream content, String extension);

	Resource load(String relativePath);

	void delete(String relativePath);

}
