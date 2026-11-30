const RANGE_FORMAT = new Intl.DateTimeFormat("es-ES", {
	day: "numeric",
	month: "short",
	year: "numeric",
});

// Fechas locales construidas por partes ("2024-05-01" con new Date() sería UTC)
function toLocalDate(isoDate: string): Date {
	const [year, month, day] = isoDate.split("-").map(Number);
	return new Date(year, month - 1, day);
}

// "12–18 ago 2024", "30 ago – 2 sept 2024"... (Intl decide qué partes repetir)
export function formatDateRange(startIsoDate: string, endIsoDate: string): string {
	return RANGE_FORMAT.formatRange(toLocalDate(startIsoDate), toLocalDate(endIsoDate));
}
