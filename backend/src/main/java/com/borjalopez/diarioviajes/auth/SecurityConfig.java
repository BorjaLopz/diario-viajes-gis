package com.borjalopez.diarioviajes.auth;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.logout.HttpStatusReturningLogoutSuccessHandler;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;

import jakarta.servlet.DispatcherType;

/**
 * Seguridad de la API: un único usuario, sesión por cookie y protección CSRF.
 *
 * <ul>
 * <li>Todo {@code /api/**} exige sesión salvo el login y "quién soy".</li>
 * <li>Sin sesión se responde 401 (no se redirige a ningún formulario: el login lo pinta
 * el front).</li>
 * <li>CSRF en modo SPA: el backend deja el token en la cookie {@code XSRF-TOKEN} y el front
 * lo devuelve en la cabecera {@code X-XSRF-TOKEN} en cada petición que modifica algo.</li>
 * </ul>
 */
@Configuration
public class SecurityConfig {

	@Bean
	SecurityFilterChain securityFilterChain(HttpSecurity http,
			SecurityContextRepository securityContextRepository) throws Exception {
		http
				.authorizeHttpRequests(auth -> auth
						// Las respuestas de error internas de Spring no deben pedir sesión otra vez
						.dispatcherTypeMatchers(DispatcherType.ERROR, DispatcherType.FORWARD).permitAll()
						.requestMatchers("/api/auth/login", "/api/auth/me").permitAll()
						.anyRequest().authenticated())
				.csrf(csrf -> csrf.spa())
				.securityContext(context -> context.securityContextRepository(securityContextRepository))
				.exceptionHandling(exceptions -> exceptions
						.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
				.logout(logout -> logout
						.logoutUrl("/api/auth/logout")
						.deleteCookies("JSESSIONID")
						.logoutSuccessHandler(new HttpStatusReturningLogoutSuccessHandler(HttpStatus.NO_CONTENT)))
				// Ni formulario de login de Spring ni Basic: el login es nuestro endpoint JSON
				.formLogin(form -> form.disable())
				.httpBasic(basic -> basic.disable());
		return http.build();
	}

	// La sesión (y con ella el usuario autenticado) se guarda en la HttpSession de Tomcat
	@Bean
	SecurityContextRepository securityContextRepository() {
		return new HttpSessionSecurityContextRepository();
	}

	@Bean
	PasswordEncoder passwordEncoder() {
		return PasswordEncoderFactories.createDelegatingPasswordEncoder();
	}

	// La contraseña llega en claro por variable de entorno; en memoria solo se guarda su hash
	@Bean
	UserDetailsService userDetailsService(AuthProperties properties, PasswordEncoder passwordEncoder) {
		return new InMemoryUserDetailsManager(User.withUsername(properties.username())
				.password(passwordEncoder.encode(properties.password()))
				.roles("OWNER")
				.build());
	}

	@Bean
	AuthenticationManager authenticationManager(UserDetailsService userDetailsService,
			PasswordEncoder passwordEncoder) {
		DaoAuthenticationProvider provider = new DaoAuthenticationProvider(userDetailsService);
		provider.setPasswordEncoder(passwordEncoder);
		return new ProviderManager(provider);
	}
}
