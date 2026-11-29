CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE place (
	id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, 
	name text NOT NULL, 
	city text,
	country_code char(2) NOT NULL,
	geom geometry(POINT, 4326) NOT NULL, 
	favorite boolean NOT NULL DEFAULT false,
	wishlist boolean NOT NULL DEFAULT false, 
	notes text, 
	created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX place_geom_idx ON place USING GIST(geom);
