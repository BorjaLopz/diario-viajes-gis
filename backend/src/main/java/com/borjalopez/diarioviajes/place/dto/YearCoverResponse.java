package com.borjalopez.diarioviajes.place.dto;

// Portada de un lugar en un año concreto: para que el mapa filtrado por año enseñe una foto de ese año
public record YearCoverResponse(int year, String thumbnailUrl) {

}
