CREATE TABLE photo (
	id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
	visit_id bigint NOT NULL REFERENCES visit(id) ON DELETE RESTRICT,
	file_path text NOT NULL UNIQUE,
	thumbnail_path text,
	original_filename text,
	mime_type text NOT NULL,
	size_bytes bigint,
	width integer,
	height integer,
	geom geometry (POINT, 4326),
	taken_at timestamp,
	created_at timestamptz NOT NULL DEFAULT now(),
	caption text,
	is_cover boolean NOT NULL DEFAULT false
);

CREATE INDEX photo_visit_id_idx ON photo (visit_id);
CREATE INDEX photo_geom_idx ON photo USING GIST(geom);
CREATE UNIQUE INDEX photo_one_cover_per_visit_idx ON photo (visit_id) WHERE is_cover;