import type { DatePrecision } from "../types/visit";

export const MIN_VISIT_DATE = "1900-01-01";

// Valor del input → fecha ISO completa. Ej.: "2014-08" + MONTH → "2014-08-01"
export function inputToIsoDate(value: string, precision: DatePrecision): string {
	switch (precision) {
		case "DAY":
			return value;
		case "MONTH":
			return `${value}-01`;
		case "YEAR":
			return `${value}-01-01`;
	}
}

// Fecha ISO completa → valor que espera cada input. Ej.: "2014-08-15" + MONTH → "2014-08"
export function isoDateToInput(isoDate: string, precision: DatePrecision): string {
	switch (precision) {
		case "DAY":
			return isoDate;
		case "MONTH":
			return isoDate.slice(0, 7);
		case "YEAR":
			return isoDate.slice(0, 4);
	}
}

// Fecha de hoy en hora local. toISOString() daría la fecha en UTC, que de madrugada puede ser otro día
export function todayIsoDate(): string {
	const now = new Date();
	const month = String(now.getMonth() + 1).padStart(2, "0");
	const day = String(now.getDate()).padStart(2, "0");
	return `${now.getFullYear()}-${month}-${day}`;
}
