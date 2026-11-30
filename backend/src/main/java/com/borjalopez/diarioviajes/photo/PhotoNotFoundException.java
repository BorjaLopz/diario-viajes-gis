package com.borjalopez.diarioviajes.photo;

import com.borjalopez.diarioviajes.common.ResourceNotFoundException;

public class PhotoNotFoundException extends ResourceNotFoundException {

	public PhotoNotFoundException(Long id) {
		super("Photo not found: " + id);
	}
}