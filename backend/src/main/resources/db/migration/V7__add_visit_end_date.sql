-- Estancias de varios días: "Lisboa, del 3 al 6 de agosto". Opcional: sin ella, la visita es
-- de un solo día. Las noches se calculan (end_date - visit_date), no se guardan.
ALTER TABLE visit ADD COLUMN end_date date;

-- Solo con fecha exacta (con mes o año no tiene sentido un rango) y nunca antes del inicio
ALTER TABLE visit ADD CONSTRAINT visit_end_date_valid CHECK (
	end_date IS NULL OR (date_precision = 'DAY' AND end_date >= visit_date)
);
