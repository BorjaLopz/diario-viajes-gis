-- Estilo de la chincheta de cada viaje: color (hex en minúsculas) y forma de la cabeza.
-- El DEFAULT solo sirve para los viajes que ya existían; el backend siempre envía ambos
ALTER TABLE trip
	ADD COLUMN color text NOT NULL DEFAULT '#f2b705',
	ADD COLUMN marker_shape text NOT NULL DEFAULT 'CIRCLE',
	ADD CONSTRAINT trip_color_is_hex CHECK (color ~ '^#[0-9a-f]{6}$'),
	ADD CONSTRAINT trip_marker_shape_valid
		CHECK (marker_shape IN ('CIRCLE', 'SQUARE', 'DIAMOND', 'TRIANGLE', 'HEXAGON'));
