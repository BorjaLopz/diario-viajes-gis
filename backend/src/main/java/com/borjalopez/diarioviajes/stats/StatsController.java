package com.borjalopez.diarioviajes.stats;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.borjalopez.diarioviajes.stats.dto.StatsResponse;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/stats")
@RequiredArgsConstructor
public class StatsController {
	private final StatsService statsService;

	// GET /api/stats?year=2025 para un año; sin year, el resumen de todo el diario
	@GetMapping
	public StatsResponse find(@RequestParam(required = false) Integer year) {
		return statsService.find(year);
	}
}
