package com.borjalopez.diarioviajes.photo.storage;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.UUID;

import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Component;

import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
public class LocalPhotoStorage implements PhotoStorage {

	// Subcarpetas por año/mes para no acabar con miles de archivos en un solo
	// directorio
	private static final DateTimeFormatter FOLDER_FORMAT = DateTimeFormatter.ofPattern("yyyy/MM");

	private final Path rootDir;

	public LocalPhotoStorage(PhotoStorageProperties properties) {
		this.rootDir = Path.of(properties.dir()).toAbsolutePath().normalize();
		try {
			Files.createDirectories(rootDir);
		} catch (IOException e) {
			throw new UncheckedIOException("No se pudo crear el directorio de fotos " + rootDir, e);
		}
		log.info("Fotos almacenadas en {}", rootDir);
	}

	@Override
	public String save(InputStream content, String extension) {
		// Siempre con "/" aunque estemos en Windows: la ruta se guarda en la BD y debe
		// valer en el NUC (Linux)
		String relativePath = LocalDate.now().format(FOLDER_FORMAT) + "/" + UUID.randomUUID() + "." + extension;
		Path target = resolve(relativePath);
		try {
			Files.createDirectories(target.getParent());
			Files.copy(content, target);
		} catch (IOException e) {
			throw new PhotoStorageException("No se pudo guardar la foto", e);
		}
		return relativePath;
	}

	@Override
	public void saveAt(String relativePath, InputStream content) {
		Path target = resolve(relativePath);
		try {
			Files.createDirectories(target.getParent());
			// Se escribe en un temporal y luego se mueve de golpe: si dos peticiones generan el mismo
			// archivo a la vez, nadie llega a leer uno a medio escribir
			Path temp = Files.createTempFile(target.getParent(), ".tmp-", null);
			try {
				Files.copy(content, temp, StandardCopyOption.REPLACE_EXISTING);
				Files.move(temp, target, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
			} finally {
				Files.deleteIfExists(temp);
			}
		} catch (IOException e) {
			throw new PhotoStorageException("No se pudo guardar la foto", e);
		}
	}

	@Override
	public boolean exists(String relativePath) {
		return Files.isReadable(resolve(relativePath));
	}

	@Override
	public Resource load(String relativePath) {
		Path file = resolve(relativePath);
		if (!Files.isReadable(file)) {
			throw new PhotoStorageException("No se encuentra el archivo " + relativePath);
		}
		return new FileSystemResource(file);
	}

	@Override
	public void delete(String relativePath) {
		try {
			Files.deleteIfExists(resolve(relativePath));
		} catch (IOException e) {
			log.warn("No se pudo borrar el archivo {}", relativePath, e);
		}
	}

	// Evita que una ruta como "../../etc/passwd" salga del directorio de fotos
	private Path resolve(String relativePath) {
		Path file = rootDir.resolve(relativePath).normalize();
		if (!file.startsWith(rootDir)) {
			throw new PhotoStorageException("Ruta fuera del almacenamiento: " + relativePath);
		}
		return file;
	}
}