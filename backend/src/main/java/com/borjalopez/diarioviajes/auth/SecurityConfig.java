package com.borjalopez.diarioviajes.auth;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcOperations;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.ObjectPostProcessor;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.session.ChangeSessionIdAuthenticationStrategy;
import org.springframework.security.web.authentication.logout.HttpStatusReturningLogoutSuccessHandler;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.webauthn.api.PublicKeyCredentialDescriptor;
import org.springframework.security.web.webauthn.api.PublicKeyCredentialRpEntity;
import org.springframework.security.web.webauthn.api.PublicKeyCredentialUserEntity;
import org.springframework.security.web.webauthn.authentication.WebAuthnAuthenticationFilter;
import org.springframework.security.web.webauthn.management.JdbcPublicKeyCredentialUserEntityRepository;
import org.springframework.security.web.webauthn.management.JdbcUserCredentialRepository;
import org.springframework.security.web.webauthn.management.PublicKeyCredentialUserEntityRepository;
import org.springframework.security.web.webauthn.management.UserCredentialRepository;
import org.springframework.security.web.webauthn.management.WebAuthnRelyingPartyOperations;
import org.springframework.security.web.webauthn.management.Webauthn4JRelyingPartyOperations;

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
 * <li>Passkeys (WebAuthn): además de la contraseña, se puede entrar con la huella o la cara del
 * dispositivo. Los endpoints son los de Spring Security, fuera de {@code /api}:
 * {@code /webauthn/register/options} y {@code /webauthn/register} (activar en un dispositivo, con
 * sesión), {@code /webauthn/authenticate/options} y {@code /login/webauthn} (entrar).</li>
 * <li>Las sesiones se guardan en PostgreSQL (Spring Session JDBC, tablas de la V8): un reinicio
 * del backend ya no cierra la sesión.</li>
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
						// Spring Session llama SESSION a su cookie (Tomcat la llamaba JSESSIONID)
						.deleteCookies("SESSION")
						.logoutSuccessHandler(new HttpStatusReturningLogoutSuccessHandler(HttpStatus.NO_CONTENT)))
				// Ni formulario de login de Spring ni Basic: el login es nuestro endpoint JSON
				// Los filtros de WebAuthn responden ellos mismos a sus rutas. Dominio y orígenes
				// van en el bean relyingPartyOperations (abajo). Sin la página de registro de
				// Spring: se activa desde el menú de la app
				.webAuthn(webAuthn -> webAuthn
						.disableDefaultRegistrationPage(true)
						// Al entrar con passkey también cambia el id de sesión (fijación de sesión),
						// igual que en el login con contraseña (AuthService)
						.withObjectPostProcessor(new ObjectPostProcessor<WebAuthnAuthenticationFilter>() {
							@Override
							public <O extends WebAuthnAuthenticationFilter> O postProcess(O filter) {
								filter.setSessionAuthenticationStrategy(new ChangeSessionIdAuthenticationStrategy());
								return filter;
							}
						}))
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

	// Las passkeys registradas se guardan en la BD (tablas user_entities y user_credentials de la
	// V8); por defecto Spring las guardaría en memoria y se perderían al reiniciar
	@Bean
	PublicKeyCredentialUserEntityRepository passkeyUserRepository(JdbcOperations jdbcOperations) {
		return new JdbcPublicKeyCredentialUserEntityRepository(jdbcOperations);
	}

	@Bean
	UserCredentialRepository passkeyCredentialRepository(JdbcOperations jdbcOperations) {
		return new JdbcUserCredentialRepository(jdbcOperations);
	}

	/*
	 * Lo que hace Spring por defecto, más un ajuste: al entrar, las opciones dicen qué passkeys
	 * valen (allowCredentials). Por defecto, sin saber aún quién entra, la lista va vacía y el
	 * navegador solo ofrece passkeys "detectables"; en Android una passkey guardada como no
	 * detectable no aparecía ("No hay llaves de acceso disponibles"). Con un único usuario, se
	 * mandan siempre las suyas.
	 */
	@Bean
	WebAuthnRelyingPartyOperations relyingPartyOperations(PublicKeyCredentialUserEntityRepository users,
			UserCredentialRepository credentials, PasskeyProperties passkeys, AuthProperties auth) {
		PublicKeyCredentialRpEntity relyingParty = PublicKeyCredentialRpEntity.builder()
				.id(passkeys.rpId())
				.name("Diario de viajes")
				.build();
		Webauthn4JRelyingPartyOperations operations = new Webauthn4JRelyingPartyOperations(users,
				credentials, relyingParty, passkeys.allowedOrigins());
		operations.setCustomizeRequestOptions(options -> options
				.allowCredentials(ownerPasskeys(users, credentials, auth.username())));
		return operations;
	}

	private static List<PublicKeyCredentialDescriptor> ownerPasskeys(
			PublicKeyCredentialUserEntityRepository users, UserCredentialRepository credentials,
			String username) {
		PublicKeyCredentialUserEntity owner = users.findByUsername(username);
		if (owner == null) {
			return List.of();
		}
		return credentials.findByUserId(owner.getId()).stream()
				.map(credential -> PublicKeyCredentialDescriptor.builder()
						.id(credential.getCredentialId())
						.transports(credential.getTransports())
						.build())
				.toList();
	}

	@Bean
	AuthenticationManager authenticationManager(UserDetailsService userDetailsService,
			PasswordEncoder passwordEncoder) {
		DaoAuthenticationProvider provider = new DaoAuthenticationProvider(userDetailsService);
		provider.setPasswordEncoder(passwordEncoder);
		return new ProviderManager(provider);
	}
}
