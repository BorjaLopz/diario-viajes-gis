package com.borjalopez.diarioviajes.photo;

import java.io.InputStream;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;

import org.springframework.stereotype.Component;

import com.drew.imaging.ImageMetadataReader;
import com.drew.lang.GeoLocation;
import com.drew.metadata.Metadata;
import com.drew.metadata.exif.ExifIFD0Directory;
import com.drew.metadata.exif.ExifSubIFDDirectory;
import com.drew.metadata.exif.GpsDirectory;
import com.drew.metadata.jpeg.JpegDirectory;
import com.drew.metadata.png.PngDirectory;

import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
public class PhotoMetadataReader {

	// Formato de fecha del estándar EXIF: "2024:08:15 18:30:05" (hora local, sin
	// zona)
	private static final DateTimeFormatter EXIF_DATE_FORMAT = DateTimeFormatter.ofPattern("yyyy:MM:dd HH:mm:ss");

	private record Size(Integer width, Integer height) {
	}

	public PhotoMetadata read(InputStream content) {
		try {
			Metadata metadata = ImageMetadataReader.readMetadata(content);
			Size size = readSize(metadata);
			// Foto girada 90°: lo que se ve tiene el ancho y el alto intercambiados
			// respecto a lo guardado
			if (isRotated(metadata)) {
				size = new Size(size.height(), size.width());
			}
			GeoLocation location = readLocation(metadata);
			return new PhotoMetadata(
					size.width(),
					size.height(),
					readTakenAt(metadata),
					location != null ? location.getLatitude() : null,
					location != null ? location.getLongitude() : null);
		} catch (Exception e) {
			// Los metadatos son un extra: si no se pueden leer, la foto se sube igual
			log.warn("No se pudieron leer los metadatos de la foto", e);
			return PhotoMetadata.EMPTY;
		}
	}

	private Size readSize(Metadata metadata) {
		JpegDirectory jpeg = metadata.getFirstDirectoryOfType(JpegDirectory.class);
		if (jpeg != null) {
			return new Size(jpeg.getInteger(JpegDirectory.TAG_IMAGE_WIDTH),
					jpeg.getInteger(JpegDirectory.TAG_IMAGE_HEIGHT));
		}
		PngDirectory png = metadata.getFirstDirectoryOfType(PngDirectory.class);
		if (png != null) {
			return new Size(png.getInteger(PngDirectory.TAG_IMAGE_WIDTH),
					png.getInteger(PngDirectory.TAG_IMAGE_HEIGHT));
		}
		return new Size(null, null);
	}

	// Orientación EXIF: 1-4 = sin girar o volteada; 5-8 = girada 90° (las fotos en
	// vertical del móvil)
	private boolean isRotated(Metadata metadata) {
		ExifIFD0Directory ifd0 = metadata.getFirstDirectoryOfType(ExifIFD0Directory.class);
		Integer orientation = ifd0 != null ? ifd0.getInteger(ExifIFD0Directory.TAG_ORIENTATION) : null;
		return orientation != null && orientation >= 5;
	}

	private LocalDateTime readTakenAt(Metadata metadata) {
		ExifSubIFDDirectory exif = metadata.getFirstDirectoryOfType(ExifSubIFDDirectory.class);
		String value = exif != null ? exif.getString(ExifSubIFDDirectory.TAG_DATETIME_ORIGINAL) : null;
		if (value == null) {
			return null;
		}
		try {
			return LocalDateTime.parse(value.trim(), EXIF_DATE_FORMAT);
		} catch (DateTimeParseException e) {
			// Hay cámaras que escriben "0000:00:00 00:00:00"
			return null;
		}
	}

	private GeoLocation readLocation(Metadata metadata) {
		GpsDirectory gps = metadata.getFirstDirectoryOfType(GpsDirectory.class);
		GeoLocation location = gps != null ? gps.getGeoLocation() : null;
		// Algunas cámaras escriben 0,0 cuando no tienen señal de GPS
		return location != null && !location.isZero() ? location : null;
	}
}