import type { Place } from "../types/place";
import type { Visit } from "../types/visit";
import { todayIsoDate } from "./visitDateInput";

// Prevista = con fecha futura (viaje ya planificado). No se guarda: el día que llega su fecha,
// pasa sola a ser una visita normal. Las fechas ISO se comparan bien como texto
export function isPlannedVisit(visit: Pick<Visit, "visitDate">): boolean {
	return visit.visitDate > todayIsoDate();
}

// Lugar al que aún no has ido: todas sus visitas son previstas (si ya fuiste una vez, cuenta como visitado)
export function isPlannedPlace(place: Pick<Place, "firstVisitDate">): boolean {
	return place.firstVisitDate !== null && place.firstVisitDate > todayIsoDate();
}
