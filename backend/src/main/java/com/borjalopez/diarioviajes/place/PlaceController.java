package com.borjalopez.diarioviajes.place;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.borjalopez.diarioviajes.place.dto.PlaceRequest;
import com.borjalopez.diarioviajes.place.dto.PlaceResponse;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.PutMapping;

@RestController
@RequestMapping("/api/places")
@RequiredArgsConstructor
public class PlaceController {
	private final PlaceService placeService;

	@GetMapping
	public List<PlaceResponse> findAll() {
		return placeService.findAll();
	}

	@GetMapping("/{id}")
	public PlaceResponse findById(@PathVariable Long id) {
		return placeService.findById(id);
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	public PlaceResponse create(@Valid @RequestBody PlaceRequest request) {
		return placeService.create(request);
	}

	@PutMapping("/{id}")
	public PlaceResponse update(@PathVariable Long id, @Valid @RequestBody PlaceRequest request) {
		return placeService.update(id, request);
	}

	@DeleteMapping("/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void delete(@PathVariable Long id) {
		placeService.delete(id);
	}

}
