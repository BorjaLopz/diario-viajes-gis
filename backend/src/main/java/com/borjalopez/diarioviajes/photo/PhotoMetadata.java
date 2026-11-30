package com.borjalopez.diarioviajes.photo;

import java.time.LocalDateTime;

// Lo que sacamos de la imagen; cualquier campo puede faltar
public record PhotoMetadata(
		Integer width,
		Integer height,
		LocalDateTime takenAt,
		Double latitude,
		Double longitude) {

	public static final PhotoMetadata EMPTY = new PhotoMetadata(null, null, null, null, null);

	public boolean hasLocation() {
		return latitude != null && longitude != null;
	}
}