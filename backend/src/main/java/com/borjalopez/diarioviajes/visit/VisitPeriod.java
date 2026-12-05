package com.borjalopez.diarioviajes.visit;

import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;

/*
 * Días que abarca una visita, según su precisión: un día, una estancia (con endDate),
 * o todo el mes / año si la fecha es imprecisa. Sirve para comprobar si cabe en un viaje.
 */
public record VisitPeriod(LocalDate start, LocalDate end, boolean exact) {

	public static VisitPeriod of(LocalDate visitDate, LocalDate endDate, DatePrecision precision) {
		return switch (precision) {
			case DAY -> new VisitPeriod(visitDate, endDate != null ? endDate : visitDate, true);
			case MONTH -> new VisitPeriod(visitDate, visitDate.with(TemporalAdjusters.lastDayOfMonth()), false);
			case YEAR -> new VisitPeriod(visitDate, visitDate.with(TemporalAdjusters.lastDayOfYear()), false);
		};
	}

	public static VisitPeriod of(Visit visit) {
		return of(visit.getVisitDate(), visit.getEndDate(), visit.getDatePrecision());
	}

	/*
	 * Con fecha exacta, la visita debe caer entera dentro del viaje. Con mes o año basta con
	 * que se solapen: "agosto de 2024" es compatible con un viaje del 3 al 10 de agosto.
	 */
	public boolean fitsWithin(LocalDate tripStart, LocalDate tripEnd) {
		if (exact) {
			return !start.isBefore(tripStart) && !end.isAfter(tripEnd);
		}
		return !start.isAfter(tripEnd) && !end.isBefore(tripStart);
	}
}
