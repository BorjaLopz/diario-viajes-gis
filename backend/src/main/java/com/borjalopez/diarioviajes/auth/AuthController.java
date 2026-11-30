package com.borjalopez.diarioviajes.auth;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.borjalopez.diarioviajes.auth.dto.LoginRequest;
import com.borjalopez.diarioviajes.auth.dto.UserResponse;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

// El logout (POST /api/auth/logout) lo gestiona Spring Security: ver SecurityConfig
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

	private final AuthService authService;

	@PostMapping("/login")
	public UserResponse login(@Valid @RequestBody LoginRequest request, HttpServletRequest httpRequest,
			HttpServletResponse httpResponse) {
		return authService.login(request, httpRequest, httpResponse);
	}

	/**
	 * Usuario de la sesión actual, o 401 si no hay sesión. Es lo primero que pide el front al
	 * cargar. Pedir el {@link CsrfToken} fuerza a Spring a escribir la cookie XSRF-TOKEN, que
	 * el front necesitará para el login.
	 */
	@GetMapping("/me")
	public ResponseEntity<UserResponse> me(Authentication authentication, CsrfToken csrfToken) {
		csrfToken.getToken();
		if (authentication == null || authentication instanceof AnonymousAuthenticationToken) {
			return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
		}
		return ResponseEntity.ok(new UserResponse(authentication.getName()));
	}
}
