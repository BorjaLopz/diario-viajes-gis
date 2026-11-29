CREATE TABLE visit (
	id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
	place_id bigint NOT NULL REFERENCES place(id) ON DELETE RESTRICT,
	rating smallint CHECK(rating BETWEEN 1 AND 5),
	notes text,
	visit_date date NOT NULL,
	date_precision text NOT NULL DEFAULT 'DAY' CHECK (date_precision IN ('DAY', 'MONTH', 'YEAR')),
	created_at timestamptz NOT NULL DEFAULT now(),
	CONSTRAINT visit_date_matches_precision CHECK (
		date_precision = 'DAY'
		OR (date_precision = 'MONTH' AND visit_date = date_trunc('month', visit_date)::date)
		OR (date_precision = 'YEAR' AND visit_date = date_trunc('year', visit_date)::date)
	)
);

CREATE INDEX visit_place_id_idx ON visit (place_id);
