package com.borjalopez.diarioviajes.home;

import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.borjalopez.diarioviajes.common.GeometryUtils;
import com.borjalopez.diarioviajes.home.dto.HomeRequest;
import com.borjalopez.diarioviajes.home.dto.HomeResponse;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class HomeService {
	private final HomeRepository homeRepository;

	// Vacío si aún no se ha indicado la casa
	public Optional<HomeResponse> find() {
		return homeRepository.findById(Home.SINGLE_ID).map(this::toResponse);
	}

	public boolean exists() {
		return homeRepository.existsById(Home.SINGLE_ID);
	}

	// Crea la casa la primera vez y la reemplaza las siguientes (siempre la misma fila)
	@Transactional
	public HomeResponse save(HomeRequest request) {
		Home home = homeRepository.findById(Home.SINGLE_ID).orElseGet(() -> {
			Home created = new Home();
			created.setId(Home.SINGLE_ID);
			return created;
		});
		home.setName(request.name().strip());
		home.setGeom(GeometryUtils.createPoint(request.latitude(), request.longitude()));
		return toResponse(homeRepository.save(home));
	}

	private HomeResponse toResponse(Home home) {
		return new HomeResponse(home.getName(), home.getGeom().getY(), home.getGeom().getX());
	}
}
