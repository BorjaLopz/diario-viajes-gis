package com.borjalopez.diarioviajes.photo;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.time.Duration;
import java.util.List;
import org.springframework.core.io.Resource;
import com.borjalopez.diarioviajes.photo.dto.PhotoFile;
import com.borjalopez.diarioviajes.photo.dto.PhotoResponse;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class PhotoController {
	private final PhotoService photoService;

	@PostMapping(path = "/visits/{visitId}/photos", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	@ResponseStatus(HttpStatus.CREATED)
	public PhotoResponse upload(@PathVariable Long visitId, @RequestParam("file") MultipartFile file) {
		return photoService.upload(visitId, file);
	}

	@GetMapping("/visits/{visitId}/photos")
	public List<PhotoResponse> findByVisit(@PathVariable Long visitId) {
		return photoService.findByVisit(visitId);
	}

	@GetMapping("/photos/{id}/file")
	public ResponseEntity<Resource> getFile(@PathVariable Long id) {
		return toFileResponse(photoService.loadFile(id));
	}

	@GetMapping("/photos/{id}/preview")
	public ResponseEntity<Resource> getPreview(@PathVariable Long id) {
		return toFileResponse(photoService.loadPreview(id));
	}

	@GetMapping("/photos/{id}/thumbnail")
	public ResponseEntity<Resource> getThumbnail(@PathVariable Long id) {
		return toFileResponse(photoService.loadThumbnail(id));
	}

	@PutMapping("/photos/{id}/cover")
	public PhotoResponse setCover(@PathVariable Long id) {
		return photoService.setCover(id);
	}

	@DeleteMapping("/photos/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void delete(@PathVariable Long id) {
		photoService.delete(id);
	}

	// El contenido de una foto nunca cambia (no se reemplaza, y los ids no se
	// reutilizan):
	// el navegador puede cachearla un año sin volver a pedirla
	private ResponseEntity<Resource> toFileResponse(PhotoFile file) {
		return ResponseEntity.ok()
				.contentType(MediaType.parseMediaType(file.mimeType()))
				.cacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePrivate())
				.body(file.resource());
	}
}