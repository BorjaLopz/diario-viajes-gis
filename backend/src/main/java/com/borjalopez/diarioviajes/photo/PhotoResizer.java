package com.borjalopez.diarioviajes.photo;

import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;

import org.springframework.stereotype.Component;

import net.coobird.thumbnailator.Thumbnails;

/**
 * Genera las versiones reducidas de una foto: la vista previa (para el visor) y la miniatura
 * (para la galería). El original se guarda siempre intacto.
 */
@Component
public class PhotoResizer {

	// Lado mayor en píxeles. La vista previa llena una pantalla de móvil o de portátil con
	// nitidez y pesa unos cientos de KB en vez de varios MB
	private static final int PREVIEW_SIZE = 2048;
	// De sobra para una galería, incluso en pantallas de alta densidad
	private static final int THUMBNAIL_SIZE = 480;
	private static final double QUALITY = 0.8;

	public record ResizedPhoto(byte[] preview, byte[] thumbnail) {
	}

	// La foto se decodifica una sola vez: la miniatura sale de la vista previa, no del original
	public ResizedPhoto resize(InputStream content, PhotoFormat format) throws IOException {
		BufferedImage preview = shrink(decode(content), PREVIEW_SIZE);
		BufferedImage thumbnail = shrink(preview, THUMBNAIL_SIZE);
		return new ResizedPhoto(encode(preview, format), encode(thumbnail, format));
	}

	public byte[] preview(InputStream content, PhotoFormat format) throws IOException {
		return encode(shrink(decode(content), PREVIEW_SIZE), format);
	}

	// Thumbnailator aplica la orientación EXIF al leer: las fotos en vertical salen derechas
	private BufferedImage decode(InputStream content) throws IOException {
		return Thumbnails.of(content).scale(1).asBufferedImage();
	}

	// size() de Thumbnailator también amplía las imágenes pequeñas: solo se reduce si hace falta
	private BufferedImage shrink(BufferedImage image, int maxSize) throws IOException {
		if (Math.max(image.getWidth(), image.getHeight()) <= maxSize) {
			return image;
		}
		return Thumbnails.of(image).size(maxSize, maxSize).asBufferedImage();
	}

	private byte[] encode(BufferedImage image, PhotoFormat format) throws IOException {
		ByteArrayOutputStream output = new ByteArrayOutputStream();
		Thumbnails.of(image)
				.scale(1)
				.outputFormat(format.getExtension())
				.outputQuality(QUALITY)
				.toOutputStream(output);
		return output.toByteArray();
	}
}
