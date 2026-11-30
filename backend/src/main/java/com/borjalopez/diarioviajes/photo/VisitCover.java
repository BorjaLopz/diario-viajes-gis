package com.borjalopez.diarioviajes.photo;

/**
 * Proyección: la foto de portada de una visita. Spring Data rellena los getters con las
 * columnas de la consulta nativa que tengan el mismo alias (visitId, photoId).
 */
public interface VisitCover {
	Long getVisitId();

	Long getPhotoId();
}
