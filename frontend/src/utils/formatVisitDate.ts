import type { DatePrecision } from "../types/visit";

const FORMAT_OPTIONS: Record<DatePrecision, Intl.DateTimeFormatOptions> = {
	DAY: { day: "numeric", month: "long", year: "numeric" },
	MONTH: { month: "long", year: "numeric" },
	YEAR: { year: "numeric" },
};

export function formatVisitDate(isoDate: string, precision: DatePrecision): string {
	const [year, month, day] = isoDate.split("-").map(Number);
	const date = new Date(year, month - 1, day);
	return new Intl.DateTimeFormat("es-ES", FORMAT_OPTIONS[precision]).format(date);
}

const SHORT_FORMAT_OPTIONS: Record<DatePrecision, Intl.DateTimeFormatOptions> = {
	DAY: { month: "short", year: "numeric" },
	MONTH: { month: "short", year: "numeric" },
	YEAR: { year: "numeric" },
};

// Versión corta para las diapositivas del carrusel: "ago 2024" o "2024"
export function formatVisitDateShort(isoDate: string, precision: DatePrecision): string {
	const [year, month, day] = isoDate.split("-").map(Number);
	const date = new Date(year, month - 1, day);
	return new Intl.DateTimeFormat("es-ES", SHORT_FORMAT_OPTIONS[precision]).format(date);
}
