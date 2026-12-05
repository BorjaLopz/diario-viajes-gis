package com.borjalopez.diarioviajes.stats;

import java.util.List;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import com.borjalopez.diarioviajes.stats.dto.StatsResponse.CountryCount;
import com.borjalopez.diarioviajes.stats.dto.StatsResponse.PeriodCount;
import com.borjalopez.diarioviajes.stats.dto.StatsResponse.PlaceDistance;
import com.borjalopez.diarioviajes.stats.dto.StatsResponse.RatedVisit;
import com.borjalopez.diarioviajes.stats.dto.StatsResponse.RoutePoint;
import com.borjalopez.diarioviajes.stats.dto.StatsResponse.TripSpan;

import lombok.RequiredArgsConstructor;

/**
 * Consultas de estadísticas. Son agregados que no encajan en ninguna entidad, así que van con
 * JdbcClient (SQL a mano, como JDBC pero sin el código repetitivo) en vez de JPA.
 * Las filas se convierten solas en records: cada columna (snake_case) va al componente con
 * el mismo nombre en camelCase.
 *
 * Las que reciben year aceptan null, que significa "todo el diario".
 */
@Repository
@RequiredArgsConstructor
class StatsRepository {

	// Las visitas previstas (fecha futura) aún no cuentan: el resumen es de lo ya vivido.
	// Pasan a contar solas cuando llega su fecha.
	// El espacio inicial y el salto final hacen falta: los bloques """ recortan los espacios del
	// final de cada línea, así que "WHERE """ + esto" quedaría pegado ("WHEREv.visit_date"), y
	// lo mismo con lo que venga detrás ("CURRENT_DATEGROUP BY")
	private static final String ALREADY_VISITED = " v.visit_date <= CURRENT_DATE\n";

	// Filtro común sobre la visita "v". Los CAST hacen falta porque, si year es null,
	// PostgreSQL no sabría de qué tipo es el parámetro
	private static final String IN_PERIOD = ALREADY_VISITED + """
			 AND (CAST(:year AS integer) IS NULL
			 OR EXTRACT(YEAR FROM v.visit_date) = CAST(:year AS integer))
			""";

	private final JdbcClient jdbcClient;

	record Totals(long visitCount, long placeCount, long tripCount) {
	}

	Totals totals(Integer year) {
		return jdbcClient.sql("""
				SELECT COUNT(*) AS visit_count,
				       COUNT(DISTINCT v.place_id) AS place_count,
				       COUNT(DISTINCT v.trip_id) AS trip_count
				FROM visit v
				WHERE """ + IN_PERIOD)
				.param("year", year)
				.query(Totals.class)
				.single();
	}

	long photoCount(Integer year) {
		return jdbcClient.sql("""
				SELECT COUNT(*)
				FROM photo ph
				JOIN visit v ON v.id = ph.visit_id
				WHERE """ + IN_PERIOD)
				.param("year", year)
				.query(Long.class)
				.single();
	}

	// list() y no single(): con la tabla vacía MIN devuelve una fila con null
	Integer firstYear() {
		return firstOrNull(jdbcClient.sql("""
				SELECT CAST(MIN(EXTRACT(YEAR FROM v.visit_date)) AS integer)
				FROM visit v
				WHERE """ + ALREADY_VISITED)
				.query(Integer.class)
				.list());
	}

	List<CountryCount> countries(Integer year) {
		return jdbcClient.sql("""
				SELECT p.country_code, COUNT(DISTINCT p.id) AS place_count
				FROM visit v
				JOIN place p ON p.id = v.place_id
				WHERE """ + IN_PERIOD + """
				GROUP BY p.country_code
				ORDER BY place_count DESC, p.country_code
				""")
				.param("year", year)
				.query(CountryCount.class)
				.list();
	}

	// "Nuevo" = su primera visita de todo el diario es de ese año (el HAVING mira todas las visitas)
	List<String> newCountryCodes(int year) {
		return jdbcClient.sql("""
				SELECT p.country_code
				FROM visit v
				JOIN place p ON p.id = v.place_id
				WHERE """ + ALREADY_VISITED + """
				GROUP BY p.country_code
				HAVING MIN(EXTRACT(YEAR FROM v.visit_date)) = :year
				ORDER BY p.country_code
				""")
				.param("year", year)
				.query(String.class)
				.list();
	}

	long newPlaceCount(int year) {
		return jdbcClient.sql("""
				SELECT COUNT(*)
				FROM (
				    SELECT v.place_id
				    FROM visit v
				    WHERE """ + ALREADY_VISITED + """
				    GROUP BY v.place_id
				    HAVING MIN(EXTRACT(YEAR FROM v.visit_date)) = :year
				) first_visits
				""")
				.param("year", year)
				.query(Long.class)
				.single();
	}

	/*
	 * Kilómetros recorridos: cada viaje es casa -> destinos por orden de fecha -> casa.
	 * Una visita sin viaje cuenta como su propia ida y vuelta (por eso el grupo es el viaje
	 * o, si no tiene, la propia visita).
	 * - LAG/LEAD dan la parada anterior y la siguiente dentro del mismo grupo.
	 * - La primera parada (sin anterior) se mide desde casa; la última (sin siguiente)
	 *   suma además la vuelta a casa.
	 * - geography mide en metros sobre el elipsoide (geometry en 4326 mediría en grados).
	 * Sin casa, el CROSS JOIN no da filas: el servicio no llama si no hay casa.
	 */
	double distanceKm(Integer year) {
		return jdbcClient.sql("""
				WITH stops AS (
				    SELECT COALESCE('t' || v.trip_id, 'v' || v.id) AS leg_group,
				           v.visit_date,
				           v.id AS visit_id,
				           CAST(p.geom AS geography) AS point
				    FROM visit v
				    JOIN place p ON p.id = v.place_id
				    WHERE """ + IN_PERIOD + """
				),
				ordered AS (
				    SELECT point,
				           LAG(point) OVER w AS previous_point,
				           LEAD(point) OVER w AS next_point
				    FROM stops
				    WINDOW w AS (PARTITION BY leg_group ORDER BY visit_date, visit_id)
				)
				SELECT COALESCE(SUM(
				           ST_Distance(COALESCE(o.previous_point, CAST(h.geom AS geography)), o.point)
				           + CASE WHEN o.next_point IS NULL
				                  THEN ST_Distance(o.point, CAST(h.geom AS geography))
				                  ELSE 0 END
				       ), 0) / 1000
				FROM ordered o
				CROSS JOIN home h
				""")
				.param("year", year)
				.query(Double.class)
				.single();
	}

	PlaceDistance farthestPlace(Integer year) {
		return firstOrNull(jdbcClient.sql("""
				SELECT p.id AS place_id, p.name, p.country_code,
				       ST_Distance(CAST(p.geom AS geography), CAST(h.geom AS geography)) / 1000 AS distance_km
				FROM place p
				CROSS JOIN home h
				WHERE p.id IN (SELECT v.place_id FROM visit v WHERE """ + IN_PERIOD + """
				)
				ORDER BY distance_km DESC
				LIMIT 1
				""")
				.param("year", year)
				.query(PlaceDistance.class)
				.list());
	}

	// Restar dos date en PostgreSQL da días: el viaje más largo es el de más diferencia
	TripSpan longestTrip(Integer year) {
		return firstOrNull(jdbcClient.sql("""
				SELECT t.id AS trip_id, t.name, t.start_date, t.end_date, t.color, t.marker_shape
				FROM trip t
				WHERE t.id IN (SELECT v.trip_id FROM visit v WHERE """ + IN_PERIOD + """
				)
				ORDER BY t.end_date - t.start_date DESC, t.start_date DESC
				LIMIT 1
				""")
				.param("year", year)
				.query(TripSpan.class)
				.list());
	}

	// Las visitas con precisión de año no dicen en qué mes fueron: no cuentan
	PeriodCount busiestMonth(int year) {
		return firstOrNull(jdbcClient.sql("""
				SELECT CAST(EXTRACT(MONTH FROM v.visit_date) AS integer) AS period,
				       COUNT(DISTINCT v.place_id) AS place_count
				FROM visit v
				WHERE EXTRACT(YEAR FROM v.visit_date) = :year AND v.date_precision <> 'YEAR'
				  AND """ + ALREADY_VISITED + """
				GROUP BY period
				ORDER BY place_count DESC, period
				LIMIT 1
				""")
				.param("year", year)
				.query(PeriodCount.class)
				.list());
	}

	PeriodCount busiestYear() {
		return firstOrNull(jdbcClient.sql("""
				SELECT CAST(EXTRACT(YEAR FROM v.visit_date) AS integer) AS period,
				       COUNT(DISTINCT v.place_id) AS place_count
				FROM visit v
				WHERE """ + ALREADY_VISITED + """
				GROUP BY period
				ORDER BY place_count DESC, period DESC
				LIMIT 1
				""")
				.query(PeriodCount.class)
				.list());
	}

	RatedVisit topRated(Integer year) {
		return firstOrNull(jdbcClient.sql("""
				SELECT p.id AS place_id, p.name, v.rating, v.visit_date
				FROM visit v
				JOIN place p ON p.id = v.place_id
				WHERE v.rating IS NOT NULL AND """ + IN_PERIOD + """
				ORDER BY v.rating DESC, v.visit_date DESC
				LIMIT 1
				""")
				.param("year", year)
				.query(RatedVisit.class)
				.list());
	}

	/*
	 * Fotos para la galería: una por visita (su portada o, si no tiene, la primera), de las
	 * visitas más recientes. DISTINCT ON se queda con la primera fila de cada visita según el
	 * ORDER BY interior; el exterior ya ordena por fecha.
	 */
	List<Long> galleryPhotoIds(Integer year, int limit) {
		return jdbcClient.sql("""
				SELECT c.photo_id
				FROM (
				    SELECT DISTINCT ON (v.id) ph.id AS photo_id, v.visit_date
				    FROM visit v
				    JOIN photo ph ON ph.visit_id = v.id
				    WHERE """ + IN_PERIOD + """
				    ORDER BY v.id, ph.is_cover DESC, ph.taken_at ASC NULLS LAST, ph.id ASC
				) c
				ORDER BY c.visit_date DESC
				LIMIT :limit
				""")
				.param("year", year)
				.param("limit", limit)
				.query(Long.class)
				.list();
	}

	// Cada visita del periodo con la posición de su lugar, de la más antigua a la más reciente.
	// ST_Y es la latitud y ST_X la longitud
	List<RoutePoint> routePoints(Integer year) {
		return jdbcClient.sql("""
				SELECT p.id AS place_id, p.name, p.country_code,
				       ST_Y(p.geom) AS latitude, ST_X(p.geom) AS longitude,
				       v.visit_date, v.date_precision
				FROM visit v
				JOIN place p ON p.id = v.place_id
				WHERE """ + IN_PERIOD + """
				ORDER BY v.visit_date, v.id
				""")
				.param("year", year)
				.query(RoutePoint.class)
				.list();
	}

	private static <T> T firstOrNull(List<T> rows) {
		return rows.isEmpty() ? null : rows.getFirst();
	}
}
