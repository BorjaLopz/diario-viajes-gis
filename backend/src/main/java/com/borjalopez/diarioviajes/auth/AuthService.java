package com.borjalopez.diarioviajes.auth;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.context.SecurityContextHolderStrategy;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.stereotype.Service;

import com.borjalopez.diarioviajes.auth.dto.LoginRequest;
import com.borjalopez.diarioviajes.auth.dto.UserResponse;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AuthService {

	private final AuthenticationManager authenticationManager;
	private final SecurityContextRepository securityContextRepository;
	private final LoginAttemptService loginAttemptService;
	private final SecurityContextHolderStrategy contextHolder = SecurityContextHolder
			.getContextHolderStrategy();

	/**
	 * Comprueba usuario y contraseña y, si son correctos, abre la sesión. Es lo que haría el
	 * formulario de login de Spring, pero con JSON: autenticar, guardar el usuario en el
	 * contexto de seguridad y persistir ese contexto en la sesión HTTP.
	 */
	public UserResponse login(LoginRequest request, HttpServletRequest httpRequest,
			HttpServletResponse httpResponse) {
		loginAttemptService.checkNotLocked();

		Authentication authentication;
		try {
			authentication = authenticationManager.authenticate(
					UsernamePasswordAuthenticationToken.unauthenticated(request.username(), request.password()));
		} catch (AuthenticationException ex) {
			loginAttemptService.loginFailed();
			throw ex;
		}
		loginAttemptService.loginSucceeded();

		// Fijación de sesión: si ya había una sesión (anónima), se cambia su id al autenticar
		if (httpRequest.getSession(false) != null) {
			httpRequest.changeSessionId();
		}
		SecurityContext context = contextHolder.createEmptyContext();
		context.setAuthentication(authentication);
		contextHolder.setContext(context);
		securityContextRepository.saveContext(context, httpRequest, httpResponse);

		return new UserResponse(authentication.getName());
	}
}
