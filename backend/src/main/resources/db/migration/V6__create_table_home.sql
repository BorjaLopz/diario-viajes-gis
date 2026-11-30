-- Casa del usuario: punto de salida y llegada de cada viaje para calcular los kilómetros.
-- Siempre hay como mucho una fila: la clave primaria solo admite el valor 1
CREATE TABLE home (
	id smallint PRIMARY KEY DEFAULT 1,
	name text NOT NULL,
	geom geometry(Point, 4326) NOT NULL,
	created_at timestamptz NOT NULL DEFAULT now(),
	CONSTRAINT home_single_row CHECK (id = 1)
);
