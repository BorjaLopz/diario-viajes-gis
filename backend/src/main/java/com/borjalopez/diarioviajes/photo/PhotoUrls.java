package com.borjalopez.diarioviajes.photo;

/**
 * URLs públicas de las fotos. Están en un único sitio porque las usan varios servicios
 * (fotos, visitas y lugares) y deben coincidir con las rutas de {@link PhotoController}.
 */
public final class PhotoUrls {

	private PhotoUrls() {
	}

	public static String file(Long photoId) {
		return "/api/photos/" + photoId + "/file";
	}

	// Versión reducida para el visor; se genera al vuelo si aún no existe
	public static String preview(Long photoId) {
		return "/api/photos/" + photoId + "/preview";
	}

	// Si la foto no tiene miniatura, el endpoint sirve el original: la URL siempre es válida
	public static String thumbnail(Long photoId) {
		return "/api/photos/" + photoId + "/thumbnail";
	}
}
