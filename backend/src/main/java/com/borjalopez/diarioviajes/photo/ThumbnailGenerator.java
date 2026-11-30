package com.borjalopez.diarioviajes.photo;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;

import org.springframework.stereotype.Component;

import net.coobird.thumbnailator.Thumbnails;

@Component
public class ThumbnailGenerator {

	// Lado mayor en píxeles: de sobra para una galería, incluso en pantallas de
	// alta densidad
	private static final int MAX_SIZE = 480;
	private static final double QUALITY = 0.8;

	// Thumbnailator aplica la orientación EXIF: las fotos en vertical salen
	// derechas
	public byte[] generate(InputStream content, PhotoFormat format) throws IOException {
		ByteArrayOutputStream output = new ByteArrayOutputStream();
		Thumbnails.of(content)
				.size(MAX_SIZE, MAX_SIZE)
				.outputFormat(format.getExtension())
				.outputQuality(QUALITY)
				.toOutputStream(output);
		return output.toByteArray();
	}
}