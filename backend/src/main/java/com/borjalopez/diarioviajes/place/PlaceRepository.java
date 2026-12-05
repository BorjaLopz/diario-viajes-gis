package com.borjalopez.diarioviajes.place;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PlaceRepository extends JpaRepository<Place, Long> {

	/*
	 * Resumen de varios lugares en una sola consulta:
	 * - "s": número de visitas de cada lugar y fecha de la primera (como texto ISO: así la
	 *   proyección no depende de cómo convierta Hibernate el tipo date en consultas nativas).
	 * - "c": con DISTINCT ON se queda, por lugar, con la primera fila según el ORDER BY:
	 *   la visita más reciente que tiene fotos y, dentro de ella, su portada (la marcada o,
	 *   si no hay, la primera de la galería). Es el mismo criterio que la portada de la visita.
	 * LEFT JOIN porque un lugar puede tener visitas sin ninguna foto.
	 * Los alias van entre comillas: sin ellas PostgreSQL los pasa a minúsculas y no
	 * coincidirían con los getters de PlaceSummary.
	 */
	@Query(value = """
			SELECT s.place_id AS "placeId",
			       s.visit_count AS "visitCount",
			       CAST(s.first_visit_date AS text) AS "firstVisitDate",
			       c.photo_id AS "coverPhotoId",
			       c.cover_year AS "coverYear"
			FROM (
			    SELECT place_id, COUNT(*) AS visit_count, MIN(visit_date) AS first_visit_date
			    FROM visit
			    WHERE place_id IN (:placeIds)
			    GROUP BY place_id
			) s
			LEFT JOIN (
			    SELECT DISTINCT ON (v.place_id)
			           v.place_id,
			           p.id AS photo_id,
			           CAST(EXTRACT(YEAR FROM v.visit_date) AS integer) AS cover_year
			    FROM visit v
			    JOIN photo p ON p.visit_id = v.id
			    WHERE v.place_id IN (:placeIds)
			    ORDER BY v.place_id, v.visit_date DESC, v.id DESC,
			             p.is_cover DESC, p.taken_at ASC NULLS LAST, p.id ASC
			) c ON c.place_id = s.place_id
			""", nativeQuery = true)
	List<PlaceSummary> findSummaries(@Param("placeIds") Collection<Long> placeIds);

	/*
	 * Viajes en los que se visitó cada lugar. Dentro de cada lugar, ordenados del más
	 * reciente al más antiguo (por su última visita): el primero da el estilo de la chincheta.
	 */
	@Query(value = """
			SELECT place_id AS "placeId", trip_id AS "tripId"
			FROM visit
			WHERE place_id IN (:placeIds) AND trip_id IS NOT NULL
			GROUP BY place_id, trip_id
			ORDER BY place_id, MAX(visit_date) DESC, trip_id DESC
			""", nativeQuery = true)
	List<PlaceTrip> findTrips(@Param("placeIds") Collection<Long> placeIds);

	/*
	 * Portada de cada lugar en cada año con fotos, mismo criterio que la portada general pero
	 * por año: DISTINCT ON (lugar, año) se queda con la visita más reciente de ese año que tiene
	 * fotos y, dentro de ella, su portada (la marcada o la primera de la galería).
	 */
	@Query(value = """
			SELECT DISTINCT ON (c.place_id, c.year)
			       c.place_id AS "placeId", c.year AS "year", c.photo_id AS "photoId"
			FROM (
			    SELECT v.place_id, v.visit_date, v.id AS visit_id,
			           CAST(EXTRACT(YEAR FROM v.visit_date) AS integer) AS year,
			           p.id AS photo_id, p.is_cover, p.taken_at
			    FROM visit v
			    JOIN photo p ON p.visit_id = v.id
			    WHERE v.place_id IN (:placeIds)
			) c
			ORDER BY c.place_id, c.year, c.visit_date DESC, c.visit_id DESC,
			         c.is_cover DESC, c.taken_at ASC NULLS LAST, c.photo_id ASC
			""", nativeQuery = true)
	List<PlaceYearCover> findYearCovers(@Param("placeIds") Collection<Long> placeIds);

	// Años en los que se visitó cada lugar, de menor a mayor (para filtrar el mapa por año)
	@Query(value = """
			SELECT DISTINCT place_id AS "placeId",
			       CAST(EXTRACT(YEAR FROM visit_date) AS integer) AS "year"
			FROM visit
			WHERE place_id IN (:placeIds)
			ORDER BY "placeId", "year"
			""", nativeQuery = true)
	List<PlaceYear> findVisitYears(@Param("placeIds") Collection<Long> placeIds);
}
