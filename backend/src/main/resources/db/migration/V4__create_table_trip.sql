-- Viaje: agrupa varias visitas (p. ej. "Lisboa y Sintra, agosto 2024")
CREATE TABLE trip (
	id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
	name text NOT NULL,
	start_date date NOT NULL,
	end_date date NOT NULL,
	notes text,
	created_at timestamptz NOT NULL DEFAULT now(),
	CONSTRAINT trip_dates_ordered CHECK (end_date >= start_date)
);

-- Opcional: no todas las visitas pertenecen a un viaje. Al borrar el viaje, sus visitas
-- se conservan (solo se desvinculan)
ALTER TABLE visit ADD COLUMN trip_id bigint REFERENCES trip (id) ON DELETE SET NULL;

CREATE INDEX visit_trip_id_idx ON visit (trip_id);
