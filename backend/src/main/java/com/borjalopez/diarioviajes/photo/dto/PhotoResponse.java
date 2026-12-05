package com.borjalopez.diarioviajes.photo.dto;

import java.time.Instant;
import java.time.LocalDateTime;

// Sin rutas de disco: el front solo ve URLs de la API
public record PhotoResponse(
		Long id,
		Long visitId,
		String url,
		String previewUrl,
		String thumbnailUrl,
		String originalFilename,
		String mimeType,
		Long sizeBytes,
		Integer width,
		Integer height,
		Double latitude,
		Double longitude,
		LocalDateTime takenAt,
		String caption,
		boolean cover,
		Instant createdAt) {
}