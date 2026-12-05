package com.borjalopez.diarioviajes.visit;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.borjalopez.diarioviajes.visit.dto.VisitRequest;
import com.borjalopez.diarioviajes.visit.dto.VisitResponse;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class VisitController {
	private final VisitService visitService;

	@GetMapping("/places/{placeId}/visits")
	public List<VisitResponse> findByPlace(@PathVariable Long placeId) {
		return visitService.findByPlace(placeId);
	}

	@PostMapping("/places/{placeId}/visits")
	@ResponseStatus(HttpStatus.CREATED)
	public VisitResponse create(@PathVariable Long placeId, @Valid @RequestBody VisitRequest request) {
		return visitService.create(placeId, request);
	}

	@GetMapping("/trips/{tripId}/visits")
	public List<VisitResponse> findByTrip(@PathVariable Long tripId) {
		return visitService.findByTrip(tripId);
	}

	@GetMapping("/visits/{id}")
	public VisitResponse findById(@PathVariable Long id) {
		return visitService.findById(id);
	}

	@PutMapping("/visits/{id}")
	public VisitResponse update(@PathVariable Long id, @Valid @RequestBody VisitRequest request) {
		return visitService.update(id, request);
	}

	@DeleteMapping("/visits/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void delete(@PathVariable Long id) {
		visitService.delete(id);
	}
}
