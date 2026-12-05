-- Tablas que definen las librerías, no el modelo del diario: se copian tal cual de sus esquemas
-- oficiales (por eso no siguen las convenciones del resto: ni bigint identity ni created_at).

-- Spring Session JDBC (spring-session-jdbc, schema-postgresql.sql): las sesiones se guardan aquí
-- en vez de en la memoria de Tomcat, así que sobreviven a los reinicios del backend.
-- Los atributos (el usuario autenticado, etc.) van serializados en ATTRIBUTE_BYTES.
CREATE TABLE spring_session (
	primary_id char(36) NOT NULL,
	session_id char(36) NOT NULL,
	creation_time bigint NOT NULL,
	last_access_time bigint NOT NULL,
	max_inactive_interval int NOT NULL,
	expiry_time bigint NOT NULL,
	principal_name varchar(100),
	CONSTRAINT spring_session_pk PRIMARY KEY (primary_id)
);

CREATE UNIQUE INDEX spring_session_ix1 ON spring_session (session_id);
CREATE INDEX spring_session_ix2 ON spring_session (expiry_time);
CREATE INDEX spring_session_ix3 ON spring_session (principal_name);

CREATE TABLE spring_session_attributes (
	session_primary_id char(36) NOT NULL,
	attribute_name varchar(200) NOT NULL,
	attribute_bytes bytea NOT NULL,
	CONSTRAINT spring_session_attributes_pk PRIMARY KEY (session_primary_id, attribute_name),
	CONSTRAINT spring_session_attributes_fk FOREIGN KEY (session_primary_id)
		REFERENCES spring_session (primary_id) ON DELETE CASCADE
);

-- Passkeys de Spring Security (user-entities-schema.sql y user-credentials-schema-postgres.sql).
-- user_entities: el usuario tal como lo ve WebAuthn (un id aleatorio, no el nombre).
CREATE TABLE user_entities (
	id varchar(1000) NOT NULL,
	name varchar(100) NOT NULL,
	display_name varchar(200),
	PRIMARY KEY (id)
);

-- user_credentials: una fila por passkey registrada (una por dispositivo). Solo se guarda la
-- clave pública: la privada nunca sale del móvil, y la huella tampoco
CREATE TABLE user_credentials (
	credential_id varchar(1000) NOT NULL,
	user_entity_user_id varchar(1000) NOT NULL,
	public_key bytea NOT NULL,
	signature_count bigint,
	uv_initialized boolean,
	backup_eligible boolean NOT NULL,
	authenticator_transports varchar(1000),
	public_key_credential_type varchar(100),
	backup_state boolean NOT NULL,
	attestation_object bytea,
	attestation_client_data_json bytea,
	created timestamp,
	last_used timestamp,
	label varchar(1000) NOT NULL,
	PRIMARY KEY (credential_id)
);
