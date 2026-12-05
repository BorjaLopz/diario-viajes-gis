const MS_PER_DAY = 24 * 60 * 60 * 1000;

// Noches entre dos fechas ISO. En UTC a propósito: con hora local, un cambio de horario
// (marzo, octubre) daría días de 23 o 25 horas
export function stayNights(startIsoDate: string, endIsoDate: string): number {
	return Math.round((toUtcMillis(endIsoDate) - toUtcMillis(startIsoDate)) / MS_PER_DAY);
}

function toUtcMillis(isoDate: string): number {
	const [year, month, day] = isoDate.split("-").map(Number);
	return Date.UTC(year, month - 1, day);
}

export function formatNights(nights: number): string {
	return nights === 1 ? "1 noche" : `${nights} noches`;
}
