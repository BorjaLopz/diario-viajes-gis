package com.borjalopez.diarioviajes.photo.dto;

import org.springframework.core.io.Resource;

// Contenido de un archivo listo para enviarlo, con su tipo
public record PhotoFile(Resource resource, String mimeType) {
}