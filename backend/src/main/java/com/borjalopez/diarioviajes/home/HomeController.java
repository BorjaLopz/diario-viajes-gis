package com.borjalopez.diarioviajes.home;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.borjalopez.diarioviajes.home.dto.HomeRequest;
import com.borjalopez.diarioviajes.home.dto.HomeResponse;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/home")
@RequiredArgsConstructor
public class HomeController {
	private final HomeService homeService;

	// 204 si aún no hay casa: no es un error, es un estado normal al empezar
	@GetMapping
	public ResponseEntity<HomeResponse> find() {
		return homeService.find()
				.map(ResponseEntity::ok)
				.orElseGet(() -> ResponseEntity.noContent().build());
	}

	// PUT porque es un recurso único: crear y reemplazar son la misma operación
	@PutMapping
	public HomeResponse save(@Valid @RequestBody HomeRequest request) {
		return homeService.save(request);
	}
}
