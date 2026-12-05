package com.borjalopez.diarioviajes.place;

/**
 * Proyección: la portada de un lugar en un año (una fila por pareja lugar-año con fotos).
 */
public interface PlaceYearCover {
	Long getPlaceId();

	Integer getYear();

	Long getPhotoId();
}
