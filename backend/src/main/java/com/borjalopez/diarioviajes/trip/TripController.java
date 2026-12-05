package com.borjalopez.diarioviajes.trip;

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

import com.borjalopez.diarioviajes.trip.dto.TripRequest;
import com.borjalopez.diarioviajes.trip.dto.TripResponse;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/trips")
@RequiredArgsConstructor
public class TripController {
	private final TripService tripService;

	@GetMapping
	public List<TripResponse> findAll() {
		return tripService.findAll();
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	public TripResponse create(@Valid @RequestBody TripRequest request) {
		return tripService.create(request);
	}

	@PutMapping("/{id}")
	public TripResponse update(@PathVariable Long id, @Valid @RequestBody TripRequest request) {
		return tripService.update(id, request);
	}

	@DeleteMapping("/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void delete(@PathVariable Long id) {
		tripService.delete(id);
	}
}
