package com.borjalopez.diarioviajes.place;

/**
 * Proyección: resumen de las visitas de un lugar para pintarlo en el mapa.
 * Los lugares sin visitas no aparecen en la consulta.
 */
public interface PlaceSummary {
	Long getPlaceId();

	Long getVisitCount();

	// Fecha ISO de la primera visita (posterior a hoy = lugar solo con visitas previstas)
	String getFirstVisitDate();

	// Portada de la visita más reciente que tiene fotos; null si ninguna tiene
	Long getCoverPhotoId();

	// Año de la visita a la que pertenece esa portada
	Integer getCoverYear();
}
