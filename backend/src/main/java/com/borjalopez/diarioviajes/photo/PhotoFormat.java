package com.borjalopez.diarioviajes.photo;

import java.util.Arrays;
import java.util.Optional;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

// Formatos admitidos, reconocidos por su firma (primeros bytes), no por la extensión ni el Content-Type,
// que los decide el cliente y pueden mentir
@RequiredArgsConstructor
public enum PhotoFormat {
	JPEG("image/jpeg", "jpg", new byte[] { (byte) 0xFF, (byte) 0xD8, (byte) 0xFF }),
	PNG("image/png", "png", new byte[] { (byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n' });

	// Bytes que hay que leer para reconocer cualquiera de los formatos
	public static final int HEADER_LENGTH = 8;

	@Getter
	private final String mimeType;
	@Getter
	private final String extension;
	private final byte[] signature;

	public static Optional<PhotoFormat> detect(byte[] header) {
		return Arrays.stream(values())
				.filter(format -> startsWith(header, format.signature))
				.findFirst();
	}

	// Para las fotos ya guardadas: su formato se comprobó al subirlas y quedó en mime_type
	public static PhotoFormat fromMimeType(String mimeType) {
		return Arrays.stream(values())
				.filter(format -> format.mimeType.equals(mimeType))
				.findFirst()
				.orElseThrow(() -> new IllegalStateException("Tipo de foto desconocido: " + mimeType));
	}

	private static boolean startsWith(byte[] data, byte[] prefix) {
		return data.length >= prefix.length
				&& Arrays.equals(data, 0, prefix.length, prefix, 0, prefix.length);
	}
}