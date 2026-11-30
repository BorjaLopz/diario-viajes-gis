package com.borjalopez.diarioviajes.photo;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PhotoRepository extends JpaRepository<Photo, Long> {

	// En PostgreSQL, con ASC los NULL van al final: las fotos sin fecha EXIF quedan
	// detrás
	List<Photo> findByVisitIdOrderByTakenAtAscIdAsc(Long visitId);

	// UPDATE masivo: se ejecuta en la BD al momento, sin cargar las entidades
	@Modifying(flushAutomatically = true)
	@Query("update Photo p set p.cover = false where p.visit.id = :visitId and p.cover = true")
	int clearCover(@Param("visitId") Long visitId);

	/*
	 * Portada de cada visita, en una sola consulta para todas las visitas pedidas.
	 * DISTINCT ON (exclusivo de PostgreSQL) se queda con la primera fila de cada visit_id
	 * según el ORDER BY: primero la marcada como portada y, si no hay, la primera de la
	 * galería (mismo orden que findByVisitIdOrderByTakenAtAscIdAsc).
	 */
	@Query(value = """
			SELECT DISTINCT ON (p.visit_id) p.visit_id AS "visitId", p.id AS "photoId"
			FROM photo p
			WHERE p.visit_id IN (:visitIds)
			ORDER BY p.visit_id, p.is_cover DESC, p.taken_at ASC NULLS LAST, p.id ASC
			""", nativeQuery = true)
	List<VisitCover> findCovers(@Param("visitIds") Collection<Long> visitIds);
}
