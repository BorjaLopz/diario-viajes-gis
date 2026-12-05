package com.borjalopez.diarioviajes.photo;

import java.io.IOException;
import java.io.InputStream;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import org.locationtech.jts.geom.Point;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import com.borjalopez.diarioviajes.common.GeometryUtils;
import com.borjalopez.diarioviajes.photo.dto.PhotoFile;
import com.borjalopez.diarioviajes.photo.dto.PhotoResponse;
import com.borjalopez.diarioviajes.photo.storage.PhotoStorage;
import com.borjalopez.diarioviajes.photo.storage.PhotoStorageException;
import com.borjalopez.diarioviajes.visit.Visit;
import com.borjalopez.diarioviajes.visit.VisitNotFoundException;
import com.borjalopez.diarioviajes.visit.VisitRepository;

import java.io.ByteArrayInputStream;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PhotoService {

	private final PhotoRepository photoRepository;
	private final VisitRepository visitRepository;
	private final PhotoStorage photoStorage;
	private final PhotoMetadataReader photoMetadataReader;
	private final PhotoResizer photoResizer;

	@Transactional
	public PhotoResponse upload(Long visitId, MultipartFile file) {
		// Primero todo lo que puede fallar sin efectos: así no se escribe nada en disco
		// en vano
		Visit visit = visitRepository.findById(visitId)
				.orElseThrow(() -> new VisitNotFoundException(visitId));
		PhotoFormat format = detectFormat(file);
		PhotoMetadata metadata = readMetadata(file);
		PhotoResizer.ResizedPhoto resized = resize(file, format);

		String filePath = storeFile(file, format);
		deleteFileIfRolledBack(filePath);

		String previewPath = previewPathOf(filePath);
		photoStorage.saveAt(previewPath, new ByteArrayInputStream(resized.preview()));
		deleteFileIfRolledBack(previewPath);

		String thumbnailPath = photoStorage.save(new ByteArrayInputStream(resized.thumbnail()), format.getExtension());
		deleteFileIfRolledBack(thumbnailPath);

		Photo photo = new Photo();
		photo.setVisit(visit);
		photo.setFilePath(filePath);
		photo.setOriginalFilename(StringUtils.getFilename(file.getOriginalFilename()));
		photo.setMimeType(format.getMimeType());
		photo.setSizeBytes(file.getSize());
		photo.setWidth(metadata.width());
		photo.setHeight(metadata.height());
		photo.setTakenAt(metadata.takenAt());
		photo.setThumbnailPath(thumbnailPath);
		if (metadata.hasLocation()) {
			photo.setGeom(GeometryUtils.createPoint(metadata.latitude(), metadata.longitude()));
		}
		return toResponse(photoRepository.save(photo));
	}

	public List<PhotoResponse> findByVisit(Long visitId) {
		if (!visitRepository.existsById(visitId)) {
			throw new VisitNotFoundException(visitId);
		}
		return photoRepository.findByVisitIdOrderByTakenAtAscIdAsc(visitId).stream()
				.map(this::toResponse)
				.toList();
	}

	// Foto de portada de cada visita (visitId -> photoId); las visitas sin fotos no aparecen
	// en el mapa. Quien la usa construye las URLs que necesite con PhotoUrls
	public Map<Long, Long> findCoverPhotoIds(Collection<Long> visitIds) {
		// "IN ()" vacío no es SQL válido: sin visitas no hay nada que buscar
		if (visitIds.isEmpty()) {
			return Map.of();
		}
		return photoRepository.findCovers(visitIds).stream()
				.collect(Collectors.toMap(VisitCover::getVisitId, VisitCover::getPhotoId));
	}

	public PhotoFile loadFile(Long id) {
		Photo photo = getPhoto(id);
		return new PhotoFile(photoStorage.load(photo.getFilePath()), photo.getMimeType());
	}

	public PhotoFile loadThumbnail(Long id) {
		Photo photo = getPhoto(id);
		// Las fotos subidas antes de tener miniaturas no tienen: se sirve el original
		String path = photo.getThumbnailPath() != null ? photo.getThumbnailPath() : photo.getFilePath();
		return new PhotoFile(photoStorage.load(path), photo.getMimeType());
	}

	/*
	 * La vista previa no tiene columna en la BD: su ruta se deriva de la del original. Desarrollo y
	 * producción comparten la BD pero no el disco, así que cada entorno genera la suya la primera vez
	 * que se pide (también para las fotos subidas antes de que existieran las vistas previas).
	 */
	public PhotoFile loadPreview(Long id) {
		Photo photo = getPhoto(id);
		String previewPath = previewPathOf(photo.getFilePath());
		if (!photoStorage.exists(previewPath)) {
			generatePreview(photo, previewPath);
		}
		return new PhotoFile(photoStorage.load(previewPath), photo.getMimeType());
	}

	@Transactional
	public PhotoResponse setCover(Long id) {
		Photo photo = getPhoto(id);
		if (!photo.isCover()) {
			// Por el índice único parcial: primero quitar la portada actual, luego marcar
			// la nueva
			photoRepository.clearCover(photo.getVisit().getId());
			photo.setCover(true);
		}
		return toResponse(photo);
	}

	@Transactional
	public void delete(Long id) {
		Photo photo = getPhoto(id);
		photoRepository.delete(photo);
		deleteFilesAfterCommit(photo);
	}

	// La llama VisitService al borrar una visita (en su misma transacción)
	@Transactional
	public void deleteAllByVisit(Long visitId) {
		List<Photo> photos = photoRepository.findByVisitIdOrderByTakenAtAscIdAsc(visitId);
		photoRepository.deleteAll(photos);
		photos.forEach(this::deleteFilesAfterCommit);
	}
	/* METODOS PRIVADOS */

	private PhotoFormat detectFormat(MultipartFile file) {
		if (file.isEmpty()) {
			throw new InvalidPhotoException("El archivo está vacío");
		}
		try (InputStream content = file.getInputStream()) {
			byte[] header = content.readNBytes(PhotoFormat.HEADER_LENGTH);
			return PhotoFormat.detect(header)
					.orElseThrow(() -> new InvalidPhotoException("Formato no admitido: solo JPEG o PNG"));
		} catch (IOException e) {
			throw new PhotoStorageException("No se pudo leer el archivo subido", e);
		}
	}

	private PhotoMetadata readMetadata(MultipartFile file) {
		try (InputStream content = file.getInputStream()) {
			return photoMetadataReader.read(content);
		} catch (IOException e) {
			throw new PhotoStorageException("No se pudo leer el archivo subido", e);
		}
	}

	private PhotoResizer.ResizedPhoto resize(MultipartFile file, PhotoFormat format) {
		try (InputStream content = file.getInputStream()) {
			return photoResizer.resize(content, format);
		} catch (IOException e) {
			throw new InvalidPhotoException("La imagen está dañada o no se puede procesar");
		}
	}

	private void generatePreview(Photo photo, String previewPath) {
		PhotoFormat format = PhotoFormat.fromMimeType(photo.getMimeType());
		try (InputStream content = photoStorage.load(photo.getFilePath()).getInputStream()) {
			byte[] preview = photoResizer.preview(content, format);
			photoStorage.saveAt(previewPath, new ByteArrayInputStream(preview));
		} catch (IOException e) {
			throw new PhotoStorageException("No se pudo generar la vista previa de la foto " + photo.getId(), e);
		}
	}

	// "2026/12/<uuid>.jpg" -> "2026/12/<uuid>-preview.jpg"
	private static String previewPathOf(String filePath) {
		int dot = filePath.lastIndexOf('.');
		return filePath.substring(0, dot) + "-preview" + filePath.substring(dot);
	}

	private String storeFile(MultipartFile file, PhotoFormat format) {
		try (InputStream content = file.getInputStream()) {
			return photoStorage.save(content, format.getExtension());
		} catch (IOException e) {
			throw new PhotoStorageException("No se pudo leer el archivo subido", e);
		}
	}

	// Si la transacción no llega a confirmarse (falla el INSERT o el commit), el
	// archivo sobra: se borra
	private void deleteFileIfRolledBack(String relativePath) {
		TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
			@Override
			public void afterCompletion(int status) {
				if (status != STATUS_COMMITTED) {
					photoStorage.delete(relativePath);
				}
			}
		});
	}

	private Photo getPhoto(Long id) {
		return photoRepository.findById(id)
				.orElseThrow(() -> new PhotoNotFoundException(id));
	}

	// Los archivos se borran solo si la transacción se confirma: si fallara, la
	// fila seguiría
	// existiendo y necesitaría sus archivos
	private void deleteFilesAfterCommit(Photo photo) {
		List<String> paths = Stream.of(photo.getFilePath(), previewPathOf(photo.getFilePath()), photo.getThumbnailPath())
				.filter(Objects::nonNull)
				.toList();
		TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
			@Override
			public void afterCommit() {
				paths.forEach(photoStorage::delete);
			}
		});
	}

	private PhotoResponse toResponse(Photo photo) {
		Long id = photo.getId();
		Point geom = photo.getGeom();
		return new PhotoResponse(
				id,
				photo.getVisit().getId(),
				PhotoUrls.file(id),
				PhotoUrls.preview(id),
				photo.getThumbnailPath() != null ? PhotoUrls.thumbnail(id) : null,
				photo.getOriginalFilename(),
				photo.getMimeType(),
				photo.getSizeBytes(),
				photo.getWidth(),
				photo.getHeight(),
				geom != null ? geom.getY() : null,
				geom != null ? geom.getX() : null,
				photo.getTakenAt(),
				photo.getCaption(),
				photo.isCover(),
				photo.getCreatedAt());
	}
}