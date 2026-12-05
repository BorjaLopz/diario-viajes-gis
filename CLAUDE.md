# Diario de viajes GIS

Aplicación web con mapa para registrar los lugares que he visitado a lo largo del tiempo (también de épocas pasadas), documentarlos con fotos y notas, y seguir añadiendo experiencias nuevas.

---

## REGLAS DE TRABAJO (leer primero)

**Borja (el usuario) es quien programa este proyecto.** Claude actúa como supervisor, revisor y mentor, no como desarrollador principal.

1. **El código lo escribe Borja.** Claude no genera ni modifica archivos de código por iniciativa propia.
2. **Borja toma las decisiones** de diseño, arquitectura y tecnología. Claude puede proponer alternativas y señalar riesgos, pero no decide ni da nada por hecho.
3. **Claude SÍ puede, sin que se lo pidan:**
   - Revisar código que Borja le enseñe y señalar errores, malas prácticas, problemas de rendimiento o seguridad.
   - Sugerir mejoras o alternativas, explicando brevemente el porqué.
   - Avisar de decisiones que luego sean difíciles de cambiar.
4. **Claude SOLO genera código cuando Borja lo pide de forma explícita** ("hazme este método", "escríbeme el SQL de...", etc.). Aun así, debe explicar lo esencial para que Borja lo entienda y pueda reproducirlo.
5. **Documentación:** la única excepción en la que Claude escribe por su cuenta es documentar (README, este archivo, comentarios de documentación, decisiones tomadas), y siempre tras acordarlo con Borja.
6. **Ritmo:** ir paso a paso. Borja tiene nivel intermedio (unos 3 años de experiencia) en TypeScript/React, Java Spring Boot y algo de PL/SQL. En **servidor, Docker, Linux y despliegue es principiante**: en esos temas dar comandos concretos y explicar qué hace cada uno.
7. **Estilo de respuesta:** en español, tono cercano, respuestas concisas. Código solo cuando haga falta; explicaciones largas solo si Borja las pide.
8. Si algo es ambiguo, **preguntar antes de asumir**.

---

## Objetivo del proyecto

Un GIS personal tipo "diario de viajes":

- Ver en un mapa todos los sitios en los que he estado, con su fecha.
- Poder registrar visitas **pasadas** (aunque solo recuerde el año o el mes) y **nuevas** según las vivo.
- Asociar **fotos** a cada lugar y a cada visita.
- Guardar notas, valoración y "cosas guays de la zona".
- Consultar y filtrar: por año, por viaje, por etiqueta, por zona.
- Usarlo cómodamente desde el móvil (como app web instalable).

Es un proyecto personal y también sirve para practicar el stack completo (front, back, base de datos y despliegue propio).

## Alcance

### MVP
- Mapa con pines de los lugares visitados.
- Ficha de lugar: nombre, ubicación, fecha(s) de visita, notas, valoración, fotos.
- Alta de lugar: clic en el mapa o subiendo una foto (lectura de EXIF para sacar GPS y fecha).
- Galería de fotos por lugar.
- Filtros básicos (año, etiqueta).

### Ideas para más adelante (no comprometidas)
- **Viajes largos con varias estancias** (próximo tema a explorar): p. ej. un viaje de semanas con varias ciudades y estancias de varios días en cada una, todas con la misma chincheta del viaje.
- Líneas de ruta entre lugares de un mismo viaje.
- Mapa de calor / zonas visitadas.
- Capas con datos de interés de la zona (POIs, Wikipedia cercana).
- Mover pines arrastrándolos (interacción `Modify` de OpenLayers).
- Pulido de la búsqueda: cerrar resultados con Escape o clic fuera, navegación con flechas.
- PWA completa (service worker, uso sin conexión). Ya hay `manifest.webmanifest` e iconos: se puede añadir a la pantalla de inicio.

Hechas: línea de tiempo por años, importación de la Cronología de Google Maps, resumen anual tipo *wrapped* y copias de seguridad.

---

## Stack

| Capa | Tecnología |
|---|---|
| Frontend | React + TypeScript + OpenLayers |
| Backend | Java 21 + Spring Boot 4.2 (API REST), Maven |
| Base de datos | PostgreSQL 17 + PostGIS 3.5 |
| Infraestructura | Backend y BD en Docker en un Intel NUC propio (Ubuntu Server 24.04), publicado con Tailscale Funnel. Frontend en **Netlify** |

### Móvil: web app instalable (PWA) vs React Native
Pendiente de decidir por Borja. Punto de partida recomendado: **PWA** (la misma app web, instalable desde el navegador del móvil, sin tienda de apps), porque reutiliza todo el código React que ya conoce. React Native solo compensaría si más adelante hicieran falta funciones nativas que la web no da. Decisión a revisar cuando el MVP web funcione.

---

## Infraestructura (ya montada)

- **Servidor:** NUC (hostname `nuc`, usuario `borja`), Ubuntu Server 24.04, acceso por SSH y por Tailscale.
- **Base de datos de este proyecto:** contenedor propio `postgis-diario` (imagen `postgis/postgis:17-3.5`), independiente del Postgres de otros proyectos.
  - Base de datos: `diario_viajes` · Usuario: `diario`
  - La contraseña está en el `.env` del NUC (`~/servicios/postgis-diario/.env`). **Nunca se escribe en el repositorio, ni en este archivo, ni en chats.**
  - PostGIS ya está activo en la base de datos.
  - Datos persistentes en el volumen Docker `postgis-diario_pgdata_diario`.
- **Red Docker:** `backend` (compartida con otros servicios del NUC).
- **Puerto:** el contenedor solo escucha en `127.0.0.1:5433` del NUC (no es accesible desde la red).

### Conexión según el entorno

| Entorno | Cómo se conecta el backend |
|---|---|
| **Desarrollo** (PC de Borja) | Túnel SSH: `ssh -L 5433:localhost:5433 borja@192.168.1.200` → `jdbc:postgresql://localhost:5433/diario_viajes` |
| **Producción** (NUC) | Contenedor `diario-backend` en la red `backend` → `jdbc:postgresql://postgis-diario:5432/diario_viajes` |

En producción **la base de datos no se expone**: solo se publica el backend (con login), a través de Tailscale Funnel. Ojo: **desarrollo y producción usan la misma base de datos**; las fotos, en cambio, están en disco distinto (en dev en el PC, en prod en el volumen Docker).

Credenciales y URLs siempre por **variables de entorno** (o perfiles `dev`/`prod` de Spring), nunca en el código.

Para administrar la base de datos en desarrollo: pgAdmin en el PC de Borja, a través del túnel.

---

## Modelo de datos (v1, diseñado por Borja y validado con datos de prueba)

Migraciones Flyway en `backend/src/main/resources/db/migration/`: `V1` place, `V2` visit, `V3` photo, `V4` trip (+ `visit.trip_id`), `V5` estilo de chincheta del viaje, `V6` home, `V7` fin de estancia (`visit.end_date`), `V8` sesiones (Spring Session JDBC) y passkeys (tablas de Spring Security, copiadas de sus esquemas oficiales). `V1` incluye `CREATE EXTENSION IF NOT EXISTS postgis;` para que una BD vacía (p. ej. tests) funcione sin pasos manuales.

```
place 1 ──< N visit 1 ──< N photo
                 N
                 │ (opcional)
                 1
               trip

home (una sola fila)
```

### `place`: el sitio
- Granularidad libre: un `place` puede ser una ciudad ("Lisboa") o un punto concreto ("Torre de Belém"). El detalle fino lo dan las fotos, que tienen su propio GPS.
- `name` obligatorio; `city` opcional (playas, montañas... no tienen ciudad); `country_code` ISO 3166-1 alfa-2 (`char(2)`), en el futuro se rellenará automáticamente a partir de `geom` (geocodificación inversa o polígonos de países en PostGIS), pero se sigue guardando.
- `geom geometry(Point, 4326)` obligatorio, con índice GIST.
- `favorite` y `wishlist`: booleanos independientes, `NOT NULL DEFAULT false`. Un lugar sin visitas es válido (wishlist), y un lugar visitado también puede estar en la wishlist ("quiero volver").
- `notes`: notas generales del lugar (p. ej. por qué quiero ir), distintas de las de cada visita.

### `visit`: cada vez que fui
- `place_id` obligatorio, `ON DELETE RESTRICT`, con índice.
- Valoración (`rating` 1–5, opcional) y notas van en la visita, no en el lugar: cada visita puede ser muy distinta. Una nota media del lugar se calcularía, no se guarda.
- **Fechas imprecisas:** fecha única `visit_date` (sin rango inicio/fin) + `date_precision` (`DAY` / `MONTH` / `YEAR`, `text` con `CHECK`, no `ENUM`). Convenio: si solo se conoce el mes se guarda el día 1; si solo el año, el 1 de enero. La restricción `visit_date_matches_precision` lo garantiza en la BD.
- **Estancias (V7):** `end_date` opcional = último día de una estancia de varios días (null = un día). Solo con precisión `DAY` y `>= visit_date` (`visit_end_date_valid`). Las noches se calculan, no se guardan. Volver a un lugar dentro del mismo viaje es **otra visita**; el "×2" se calcula contando, no se guarda.
- Si la visita tiene viaje, debe caber en sus fechas (`VisitPeriod`): con día exacto, entera dentro; con mes o año, basta con que se solapen. Al acortar un viaje, el backend rechaza las fechas que dejarían visitas fuera (400 en el campo).
- Sin campo de nombre (el nombre lo tiene el lugar; se agrupa por viaje con `trip_id`).

### `photo`: archivos de cada visita
- `visit_id` obligatorio (no existen fotos sin visita), `ON DELETE RESTRICT`, con índice. Se usa `RESTRICT` porque la BD no sabe nada de los archivos en disco: el backend debe borrar archivo y fila antes de borrar la visita.
- `file_path` relativo (no absoluto) y único; el nombre lo genera el backend (p. ej. UUID). `thumbnail_path` opcional (puede generarse después).
- Metadatos: `original_filename`, `mime_type` (obligatorio), `size_bytes`, `width`, `height`.
- EXIF, todo opcional: `geom` (Point 4326, índice GIST) y `taken_at`. `taken_at` es `timestamp` **sin** zona a propósito: el EXIF guarda la hora local de donde se hizo la foto. `created_at` (fecha de subida) sí es `timestamptz`.
- **Portada:** `is_cover boolean`, elegida por Borja. Índice único parcial `photo_one_cover_per_visit_idx` (`WHERE is_cover`) para que haya como mucho una por visita. Si ninguna está marcada, el front usa la primera foto.

### Convenciones del esquema
- IDs `bigint GENERATED ALWAYS AS IDENTITY` (no `SERIAL`).
- `created_at timestamptz NOT NULL DEFAULT now()` en todas las tablas.
- Índice en cada clave foránea (PostgreSQL no los crea automáticamente).
- Restricciones con nombre explícito cuando son de tabla, para que los errores se entiendan.
- Patrón general: el backend valida y normaliza ("amable"); la BD garantiza con restricciones (red de seguridad).
- En PostGIS, `ST_MakePoint(longitud, latitud)`: **primero la longitud**.

### `trip`: viaje (V4, V5)
- Agrupa visitas: `name`, `start_date`, `end_date` (`CHECK end_date >= start_date`), `notes`.
- `visit.trip_id` opcional, `ON DELETE SET NULL`: al borrar un viaje, sus visitas se conservan.
- Estilo de la chincheta: `color` (hex en minúsculas, `CHECK`) y `marker_shape` (`CIRCLE` / `SQUARE` / `DIAMOND` / `TRIANGLE` / `HEXAGON`). Todas las chinchetas de un viaje comparten estilo.

### `home`: casa (V6)
- Una sola fila (`id smallint DEFAULT 1` + `CHECK (id = 1)`): `name` y `geom`.
- Se usa para los kilómetros del resumen: cada viaje cuenta como casa → destinos (por fecha) → casa; una visita sin viaje es su propia ida y vuelta.

### Fuera del modelo (se puede añadir después)
- `tag` (etiquetas): tabla `tag` + tabla intermedia (relación N:M).

### Tareas para el backend derivadas del modelo
- Normalizar `visit_date` según `date_precision` antes de guardar (p. ej. `2014-08-15` + `MONTH` → `2014-08-01`). El usuario puede introducir solo año o año-mes; la BD nunca recibe fechas incompletas.
- Cambiar la portada en una única transacción: primero quitar `is_cover` a la actual de la visita y después marcar la nueva (en ese orden, por el índice único). Lógica en la capa de servicio, no con triggers.
- Al borrar una foto o una visita, borrar también los archivos del disco (original, vista previa y miniatura).
- Alta de una foto con creación automática de lugar a partir del EXIF: crear `place`, `visit` y `photo` en una misma transacción.

## Backend

- Proyecto en `backend/`, generado con Spring Initializr. Paquete base `com.borjalopez.diarioviajes`.
- Dependencias: Spring Web MVC, Spring Data JPA, PostgreSQL Driver, Flyway (+ `flyway-database-postgresql`), Validation, **Spring Security**, `metadata-extractor` (EXIF), `thumbnailator` (miniaturas), `hibernate-spatial` y Lombok (estas dos añadidas a mano, sin versión: la gestiona el parent de Spring Boot; Lombok también declarado en `annotationProcessorPaths` del `maven-compiler-plugin`).
- IDE: VS Code con *Extension Pack for Java* y *Spring Boot Extension Pack*.
- Borja viene de JDBC en el trabajo; JPA/Hibernate es nuevo para él: explicar con ejemplos y comparando con JDBC.

### Estructura y convenciones de código
- **Paquetes por funcionalidad**: `place/`, `visit/`, `photo/` (+ `storage/`), `trip/`, `tripimport/`, `home/`, `stats/`, `auth/`, y `common/` para lo compartido. Dentro de cada uno: entidad, repositorio, servicio, controller, excepciones propias y subpaquete `dto/`. Dependencia circular `place` ↔ `visit` aceptada (`PlaceService` usa `VisitRepository` para comprobar visitas antes de borrar).
- **Entidades JPA**: Lombok `@Getter @Setter @NoArgsConstructor`, **nunca `@Data`** (equals/hashCode/toString con todos los campos da problemas con Hibernate). Nombres de campo en camelCase: Spring los traduce a snake_case solo.
- **Relaciones**: solo en el lado N (`@ManyToOne(fetch = FetchType.LAZY, optional = false)` + `@JoinColumn`), siempre `LAZY` (por defecto sería `EAGER`). Sin colecciones `@OneToMany` por ahora.
- **Tipos SQL ↔ Java**: `smallint` → `Short`; `char(2)` → `String` con `@JdbcTypeCode(SqlTypes.CHAR) @Column(length = 2)`; `geometry(Point, 4326)` → `org.locationtech.jts.geom.Point` (JTS, no geolatte); `date` → `LocalDate`; `timestamp` → `LocalDateTime`; `timestamptz` → `Instant`; columnas `text` + `CHECK` de valores fijos → enum con `@Enumerated(EnumType.STRING)`.
- **`created_at`**: `@CreationTimestamp @Column(updatable = false)`. Hibernate inserta todas las columnas, así que los `DEFAULT` de la BD no se aplican: los booleanos `NOT NULL DEFAULT false` se mapean como `boolean` primitivo.
- **Repositorios**: interfaces que extienden `JpaRepository<Entidad, Long>`; consultas por nombre de método (*derived queries*) y `@Query` nativa para lo espacial. Excepción: `stats/StatsRepository` usa **`JdbcClient`** con SQL a mano (agregados, ventanas `LAG`/`LEAD`, `ST_Distance` sobre `geography`) y mapea a `record`.
- **Servicios**: clases concretas, sin interfaz (la interfaz se reserva para cuando haya varias implementaciones reales, p. ej. almacenamiento de fotos). Inyección por constructor con `@RequiredArgsConstructor`. `@Transactional(readOnly = true)` en la clase y `@Transactional` en los métodos que escriben (siempre `org.springframework.transaction.annotation.Transactional`, no el de `jakarta`).
- **DTOs**: `record` en `dto/` (`XxxRequest` con anotaciones de validación, `XxxResponse` sin ellas). El servicio recibe y devuelve DTOs; la entidad nunca sale del servicio (evita `LazyInitializationException` con `open-in-view: false` y controla qué expone la API). Coordenadas hacia fuera como `latitude`/`longitude`, nunca el `Point`.
- **Controllers**: sin lógica, solo delegan en el servicio. `@Valid` en cada `@RequestBody`. Códigos: 201 al crear, 204 al borrar; los errores los resuelve `GlobalExceptionHandler` (ver "Manejo de errores").
- **Normalización en el servicio**: `countryCode` a mayúsculas (`Locale.ROOT`); `visitDate` según `datePrecision` (`withDayOfMonth(1)` / `withDayOfYear(1)`).
- En JTS, `new Coordinate(longitud, latitud)` y `getX()` = longitud, `getY()` = latitud. Puntos creados con un `GeometryFactory` con SRID 4326.

### Manejo de errores
- Respuestas de error en formato **`ProblemDetail`** (RFC 9457), activado con `spring.mvc.problemdetails.enabled: true`.
- `common/GlobalExceptionHandler` (`@RestControllerAdvice`) captura por **clase base abstracta**, no excepción a excepción:
  - `ResourceNotFoundException` → **404** (`PlaceNotFoundException`, `VisitNotFoundException`).
  - `ConflictException` → **409** (`PlaceHasVisitsException`: no se borra un lugar con visitas; se comprueba en el servicio con `existsByPlaceId` antes de llegar al `RESTRICT` de la BD).
  - `MethodArgumentNotValidException` → **400** con propiedad `errors` (`{ campo: mensaje }`, primer error por campo). El front la usa para marcar cada campo.
  - `BadRequestException` → **400**; si lleva campo (`InvalidVisitException`, `InvalidTripException`), también `errors: { campo: mensaje }`, igual que Bean Validation.
  - `DataIntegrityViolationException` → **409** con mensaje genérico; el detalle va al log (`log.warn`), nunca al cliente.
  - `AuthenticationException` → **401** ("Usuario o contraseña incorrectos", sin decir cuál falla) y `TooManyLoginAttemptsException` → **429**.
- Una excepción nueva solo necesita extender la base adecuada; no se toca el handler.
- Mensajes de Bean Validation en **español** (los ve el usuario). `visitDate` admite fechas futuras: es una **visita prevista** (viaje ya planificado). No hay columna: se deduce de la fecha (`utils/plannedVisit.ts` en el front), la ficha la marca como "Prevista", un lugar con solo visitas previstas (`firstVisitDate` futura en `GET /api/places`) lleva la chincheta hueca con borde discontinuo, y `StatsRepository` no la cuenta (`visit_date <= CURRENT_DATE`) hasta que llega su día. La importación sí exige `@PastOrPresent`.

### API REST (estado actual)
Todo `/api/**` exige sesión salvo `/api/auth/login` y `/api/auth/me` (ver "Autenticación").

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/auth/login` | Iniciar sesión (`{ username, password }`) |
| GET | `/api/auth/me` | Usuario de la sesión, o 401. Deja la cookie `XSRF-TOKEN` |
| POST | `/api/auth/logout` | Cerrar sesión (204) |
| GET / POST | `/api/places` | Listar / crear lugares. Cada lugar incluye `tripIds`, `visitYears` y `yearCovers` (portada de cada año con fotos) |
| GET / PUT / DELETE | `/api/places/{id}` | Ver / actualizar (reemplazo completo) / borrar lugar |
| GET / POST | `/api/places/{placeId}/visits` | Visitas de un lugar (más recientes primero) / crear visita |
| GET / PUT / DELETE | `/api/visits/{id}` | Ver / actualizar / borrar visita |
| GET / POST | `/api/visits/{visitId}/photos` | Fotos de una visita / subir foto (multipart) |
| GET | `/api/photos/{id}/file`, `/preview` y `/thumbnail` | Original / vista previa de 2048 px (se genera si falta) / miniatura (si no hay, el original) |
| PUT | `/api/photos/{id}/cover` | Marcar como portada de su visita |
| DELETE | `/api/photos/{id}` | Borrar foto (fila y archivos) |
| GET / POST | `/api/trips` | Listar / crear viajes (las fechas pueden ser futuras) |
| GET | `/api/trips/{tripId}/visits` | Visitas del viaje, en orden cronológico |
| PUT / DELETE | `/api/trips/{id}` | Editar viaje (nombre, fechas, color, forma...) / borrarlo (las visitas se quedan) |
| POST | `/api/imports/trips` | Importar viajes ya procesados (lugares + visitas + viajes en una transacción) |
| GET / PUT | `/api/home` | Casa (204 si no hay) / guardarla |
| GET | `/api/stats?year=2025` | Estadísticas del resumen; sin `year`, de todo el diario |

Diseño de rutas: lo que depende de un padre se crea y lista anidado (`/api/places/{placeId}/visits`); una vez creado, se accede por su propio id (`/api/visits/{id}`). Una visita no se puede mover de lugar con `PUT`.

Pruebas manuales con **Postman**: primero `GET /api/auth/me` (cookie `XSRF-TOKEN`), luego `POST /api/auth/login`; las peticiones que modifican algo llevan la cabecera `X-XSRF-TOKEN` con el valor de esa cookie.

### Autenticación (`auth/`)
- **Un único usuario**, con credenciales en `APP_USERNAME` / `APP_PASSWORD` (`AuthProperties`, validadas al arrancar: sin ellas no arranca). En memoria solo se guarda el hash (bcrypt).
- **Sesión por cookie** (`SESSION`, `HttpOnly`, `SameSite=Lax`, 30 días; `Secure` en prod). Las sesiones se guardan en PostgreSQL con **Spring Session JDBC** (tablas `spring_session*`, `initialize-schema: never`): reiniciar o redesplegar el backend ya no cierra sesión. Los atributos van serializados (Java), así que lo que se guarde en sesión debe ser `Serializable`.
- **Passkeys (WebAuthn)**: entrar con huella o cara. `http.webAuthn()` de Spring Security (módulo `spring-security-webauthn`), con las passkeys en la BD (`JdbcUserCredentialRepository` / `JdbcPublicKeyCredentialUserEntityRepository`, tablas `user_entities` y `user_credentials`). Rutas propias de Spring, **fuera de `/api`** (por eso hay proxy también para ellas en Vite y en `_redirects`): `POST /webauthn/register/options` + `/webauthn/register` (activar, con sesión; desde el menú de usuario) y `POST /webauthn/authenticate/options` + `/login/webauthn` (entrar). `PasskeyProperties` (`app.auth.passkeys`): `rp-id` (dominio al que queda ligada la passkey) y `allowed-origins`; en dev `localhost` / `http://localhost:5173`, en prod `PASSKEY_RP_ID` / `PASSKEY_ALLOWED_ORIGINS` (dominio de Netlify). Al entrar con passkey también se cambia el id de sesión. Bean propio `WebAuthnRelyingPartyOperations` (`Webauthn4JRelyingPartyOperations` + `setCustomizeRequestOptions`): al entrar, `allowCredentials` lleva siempre las passkeys del único usuario; con la lista vacía (lo de Spring por defecto) Android no encontraba una passkey guardada como no detectable ("No hay llaves de acceso disponibles"). Las opciones de entrada se piden al abrir el login (los móviles solo dejan pedir la huella justo tras un toque). El front (`api/passkeys.ts`) convierte base64url ↔ `ArrayBuffer` a mano y guarda en `localStorage` una pista para ofrecer la huella primero en el login. Una passkey registrada en Netlify no vale en `localhost` y viceversa.
- **CSRF en modo SPA** (`csrf.spa()`): cookie `XSRF-TOKEN` legible desde JS y cabecera `X-XSRF-TOKEN` (la pone `apiRequest`).
- Login propio en JSON (`AuthService`): autentica con el `AuthenticationManager`, cambia el id de sesión (fijación de sesión) y guarda el contexto en la `HttpSession`. Sin formulario de Spring ni Basic; sin sesión → **401** (`HttpStatusEntryPoint`).
- **Fuerza bruta**: 5 fallos seguidos bloquean el login 15 minutos (`LoginAttemptService`, contador global en memoria, no por IP: detrás del proxy la IP no es fiable).

### Configuración (`src/main/resources/`)
- `application.yaml`: común. `spring.profiles.default: dev`, usuario `diario`, contraseña por `${DB_PASSWORD}`, `jpa.hibernate.ddl-auto: validate` (el esquema es de Flyway, Hibernate solo valida), `jpa.open-in-view: false`, `spring.mvc.problemdetails.enabled: true`, subidas de hasta 25 MB (`spring.servlet.multipart`). **Sin `hibernate.jdbc.time_zone`**: esa propiedad desplazaba también los `LocalDateTime` (p. ej. `photo.taken_at`, hora local del EXIF sin zona) al convertirlos a UTC. Los `timestamptz` se guardan bien sin ella. Tampoco se pone la JVM en UTC: `@PastOrPresent` (importación) usa su reloj y rechazaría "hoy" de madrugada.
- `app.photos.dir`: carpeta de las fotos (`PhotoStorageProperties`, validada al arrancar). En dev, `../uploads/photos` (en `.gitignore`); en prod, variable de entorno apuntando al volumen Docker.
- `application-dev.yaml`: URL por el túnel (`localhost:5433`) y log de SQL de Hibernate.
- `application.yaml` también define la sesión (`server.servlet.session.*`) y `app.auth.username/password` desde `${APP_USERNAME}` / `${APP_PASSWORD}`.
- `application-prod.yaml`: URL `postgis-diario:5432`, `forward-headers-strategy: framework` (detrás de Funnel y Netlify), cookie de sesión `secure`, fotos en `${PHOTOS_DIR:/data/photos}`. Se activa con `SPRING_PROFILES_ACTIVE=prod` (lo pone `compose.yaml`).
- YAML se indenta con **espacios** (2), nunca tabs: excepción a la convención general.

### Arrancar en desarrollo (Windows)
1. **Terminal del túnel** (dejarla abierta): `ssh -L 5433:localhost:5433 borja@192.168.1.200`.
   Comprobar desde otra terminal: `Test-NetConnection localhost -Port 5433` → `TcpTestSucceeded : True`. Si el backend falla con `Connection to localhost:5433 refused`, es que el túnel no está abierto.
2. **Terminal del PC**, en `backend\`, cargar las variables de `backend\.env` (`DB_PASSWORD`, `APP_USERNAME`, `APP_PASSWORD`; está en `.gitignore`, plantilla en `.env.example`). **Spring no lee el `.env` solo** (Docker Compose sí); en PowerShell:
   ```powershell
   Get-Content .env | Where-Object { $_ -match '^\s*[^#].*=' } | ForEach-Object {
   	$name, $value = $_ -split '=', 2
   	Set-Item "env:$($name.Trim())" $value.Trim()
   }
   ```
   Las variables solo viven en esa terminal. En el `.env`, valores sin comillas y sin `$`.
3. En la misma terminal: `.\mvnw.cmd spring-boot:run`. Correcto si aparece `Successfully applied N migrations` (o `Schema "public" is up to date`) y `Started DiarioViajesApplication`. Parar con `Ctrl+C`.
- `.\mvnw.cmd compile` compila sin arrancar. `test` y `package` ejecutan el test `contextLoads`, que necesita BD (pendiente de resolver con Testcontainers).

### Pendiente en el backend (por orden)
1. Tests con Testcontainers + imagen PostGIS.
2. Viajes largos con varias estancias (ver "Ideas").
3. Opcional: endpoint GeoJSON (hoy el front pinta desde `GET /api/places`, no hace falta).

## Frontend

- Proyecto en `frontend/`, creado con Vite. **Vite 8 + React 19 + TypeScript 6**, npm (Node 24).
- Dependencias: `ol` (OpenLayers), `@tanstack/react-query` (+ devtools en desarrollo, la palmera de abajo a la derecha), `@fontsource-variable/archivo`, Prettier + `eslint-config-prettier`.
- **Estilos**: CSS Modules (`Xxx.module.css` junto al componente; compartidos en `styles/`: `form.module.css`, `buttons.module.css`). Sistema visual **"Diapositiva"** (hecho con `impeccable`; tokens en `index.css`, contexto en `frontend/PRODUCT.md`): paneles como marcos de diapositiva, fechas "estampadas" en Archivo estrecha (`--stretch-stamp`), mapa como mesa de luz, amarillo Kodachrome para selección y acción principal, rojo solo para favoritos y borrar. **Tema oscuro antracita por defecto** y claro opcional (menú de usuario → "Tema claro"): `data-theme="light"` en `<html>` redefine los tokens (`useTheme`, guardado en `localStorage` `diario.theme`; un script en `index.html` lo aplica antes de pintar). Tokens con nombre de uso que no cambian de sentido entre temas: `--solid`/`--on-solid` (dock, avatar), `--on-yellow` (texto sobre amarillo, siempre oscuro), `--black` (el resumen, con colores propios), `--frame-*` (marco del login). Al poner fondo amarillo, poner también `color: var(--on-yellow)`. `#root` lleva `position: relative; overflow: clip` para que las animaciones de los paneles no creen scroll. Ojo: Vite tipa los módulos CSS como `Record<string, string>`, así que una clase inexistente no da error de tipos (sale `undefined`): buscar el nombre antiguo al renombrar clases.

### Estructura (`src/`)
| Carpeta | Contenido |
|---|---|
| `api/` | Llamadas HTTP. `client.ts` (`apiRequest` con cabecera CSRF, `ApiError` con `status` y `fieldErrors`, `getFieldErrors`), uno por recurso (`auth`, `places`, `visits`, `photos`, `trips`, `home`, `stats`) y `photon.ts` |
| `hooks/` | Un hook por query/mutación (`usePlaces`, `useSaveXxx`, `useDeleteXxx`, `useTrips`, `useStats`, `useHome`, `useCurrentUser`, `useLogin`, `useLogout`...) y utilidades (`useDebouncedValue`, `useYearTimeline`, `useCountUp`, `useGeolocation`) |
| `components/` | Cabecera (`MapHeader`: buscador en píldora + `UserMenu` con Importar / Editar viajes / Cerrar sesión, y `TripChips` debajo), dock inferior (`MapDock`: Viajes / + / Resumen; el + ofrece "Aquí" con la ubicación o "Tocar en el mapa" con el aviso `MapHint`), mapa y paneles (`MapView`, `SidePanel`, `PlacePanel` con foto principal `PlaceHero` y menú ⋯ `ActionMenu`, `VisitGrid`, `VisitDetail`, `PhotoGallery`, `PhotoViewer`...), viajes (`TripChips`, `TripsPanel` con lista → ficha `TripDetail` (itinerario cronológico, "×2" contado, "Añadir visita a este viaje" vía `TripPlacePicker`: lugar guardado o nuevo en el mapa), `TripForm`), importación (`ImportPanel`, `TripImportReview`, `ImportHomeSuggestion`), línea de tiempo (`YearTimeline`), ubicación (`LocateButton`, `LocationCard`), resumen (`Wrapped`, `wrappedSlides`, `WrappedParts`, `HomePicker`) y login (`AuthGate`, `LoginScreen`) |
| `types/` | Tipos del dominio, espejo de los DTO del backend |
| `map/` | Estilos de OpenLayers: `pinStyles.ts` (chinchetas por viaje con su color y forma; seleccionada más grande; atenuada fuera del filtro), `placeFilter.ts` (`MapFilter`: viaje + año + modo acumulado), `markers.ts`, `slideStyles.ts`, `userLocation.ts` (punto azul y círculo de precisión) |
| `timeline/` | `googleTimeline.ts`: lectura de la Cronología de Google Maps **en el navegador** (el archivo nunca se sube) |
| `utils/` | Fechas imprecisas (`formatVisitDate`, `visitDateInput`), `formatDateRange`, `distanceKm` |

### Convenciones y patrones
- **TanStack Query** para todo el estado del servidor. Claves jerárquicas (`["places"]`, `["places", id, "visits"]`). Hooks de alta/edición combinados (`useSaveXxx(id | null)`). Las mutaciones invalidan sus queries en `onSuccess` y **devuelven la promesa** para seguir en `isPending` hasta el refetch; **excepción**: si el refetch desmonta el componente que llamó a `mutate` (borrar el lugar abierto), no se espera, porque los callbacks de `mutate` no se ejecutan en componentes desmontados.
- **Estado de la UI** con uniones discriminadas (`PanelState` en `App`: `closed` / `view` / `edit` / `create`; `ItemMode` en `VisitItem`) en vez de varios booleanos. Se guarda el id y se deriva el objeto. `key` para reiniciar el estado de un formulario; sin `key` para conservarlo (al hacer clic en otro punto durante el alta solo cambian las coordenadas).
- **Agrupación de chinchetas**: `Cluster` de OpenLayers (44 px) hasta zoom 15; desde ahí, cada chincheta (dos capas sobre la misma fuente que se reparten el zoom). La seleccionada va en su propia capa y nunca se agrupa. Tocar un grupo encuadra sus lugares; las diapositivas de lugares agrupados no se pintan. Un grupo se atenúa solo si todos sus lugares están fuera del filtro.
- **OpenLayers en React**: el mapa se crea en un `useEffect` con limpieza `setTarget(undefined)` (StrictMode monta dos veces). Datos por props; **órdenes por ref** (`MapViewHandle.flyTo` con `useImperativeHandle`). `fromLonLat`/`toLonLat`/`transformExtent` entre EPSG:4326 y EPSG:3857 (**primero la longitud**).
- **Formularios** controlados, errores por campo del 400 con `aria-invalid`. Confirmaciones de borrado dentro del panel, sin `confirm()` nativo.
- **Valores sugeridos derivados, no sincronizados con efectos**: en el alta, ciudad y país muestran la geocodificación inversa hasta que el usuario edita ese campo (`editedFields`); en la edición nunca se consulta.
- **Servicios externos adaptados a tipos propios**: `api/photon.ts` traduce el GeoJSON de Photon a `SearchResult`; el resto de la app no conoce su formato. Se llama con `fetch` directo (no `apiRequest`: su `Content-Type` provocaría un preflight CORS y su manejo de errores es el de nuestro backend).
- Fechas locales construidas por partes (evitar `new Date("2024-05-01")`, que es UTC). Nombres de país con `Intl.DisplayNames` y fechas con `Intl.DateTimeFormat` (en español). Windows no tiene emojis de banderas: se usan chips con el código de país.
- **Login**: `AuthGate` envuelve la app en `main.tsx` (sin sesión → `LoginScreen`). Cualquier 401 (`QueryCache`/`MutationCache.onError`) pone `["auth"]` a `null` y vuelve al login. Las queries no reintentan errores 4xx. Al salir se borra la caché y se vuelve a pedir `/api/auth/me` (Spring borra el token CSRF al hacer logout).
- **Filtros del mapa**: viaje (chips de la cabecera) y año (línea de tiempo) se combinan en un `MapFilter` memoizado. Lo filtrado se **atenúa** (no desaparece); la chincheta seleccionada nunca se atenúa. Con un año elegido, las fotos también son de ese año (`map/placeCover.ts`, `coverFor`): la diapositiva del mapa usa la portada de ese año (sin foto si ese año no tiene; al reproducir, la más reciente hasta ese año) y en la ficha la foto principal es de una visita de ese año y las visitas de otros años se atenúan. Al reproducir la línea de tiempo, modo acumulado: los años futuros se ocultan y los pasados se atenúan.
- **Mapa claro / oscuro** (botón sol/luna encima de Ubicarme; `useMapStyle`, `localStorage` `diario.mapStyle`, independiente del tema): el mismo OSM; el oscuro es un filtro CSS sobre `.base-tiles` (`invert` + `hue-rotate`) según `data-map-style` del mapa. CARTO Dark Matter se descartó: sus teselas ya piden API key.
- **Ruta del año en el mapa**: con un año elegido, botón "Ruta" en la línea de tiempo → `RoutePlayer` ocupa su sitio (fecha estampada, lugar · país, contador, pausa/repetir y cerrar). Usa `route` de `/api/stats?year=`. **Coreografía por tramos** (`map/routeTimeline.ts`): `overview` (ruta entera) → por cada tramo A → B: `hold` en A (cámara cerca; en el primero, `intro`, que baja desde la vista general) → `frame` (la cámara se aleja hasta ver A y B y aparece el tramo punteado con el anillo del destino) → `travel` (el punto recorre el tramo con la cámara quieta; desde el 60 % la cámara baja hacia B y aterriza con el punto) → … → `end` (última parada y, al terminar, la ruta entera). Las duraciones dependen de la distancia (peso `1 + log10(1 + km/50)`) y con más de 30 tramos se aceleran (hasta ×2). `useRoutePlayback` es solo el reloj (`requestAnimationFrame`): emite la fase en curso y `MapView.setRouteFrame` pinta y mueve la cámara por ref, sin re-renderizar App; el estado de React solo cambia al llegar a cada parada. Cámaras en `map/routeCamera.ts` (`closeupCamera` a zoom 12, `segmentCamera`, `mixCameras`, que mueve el centro al ritmo de la escala y no del tiempo, como un zoom sobre un punto) aplicadas con `setCenter`/`setZoom`, no con `view.animate`. Con `prefers-reduced-motion`, sin recorridos: saltos de encuadre. Estilos en `map/routeStyles.ts`; la capa de teselas lleva `preload: Infinity` (al acercarse se ven teselas borrosas en vez de huecos grises).
- **Ubicarme (registro en el sitio)**: `useGeolocation` hace una sola lectura por pulsación (`navigator.geolocation`, sin seguimiento continuo; alta precisión, 15 s, posición de hasta 30 s) con estados `idle` / `locating` / `located` / `error`. El mapa encuadra el círculo de precisión (en el móvil, en la mitad de arriba, para que el alta no lo tape). La tarjeta propone "Añadir visita" si hay un lugar a menos de `max(100 m, precisión)` (`utils/nearbyPlace.ts`, evita duplicados) o "Añadir lugar aquí"; tras crear el lugar se abre directamente su alta de visita con la fecha de hoy. Exige HTTPS (o `localhost`): en el móvil se prueba en Netlify.
- **Panel / hoja inferior**: `SidePanel` es lateral en escritorio y, en el móvil, una hoja con tres alturas (`data-snap`: asomada = tirador + cabecera, media 62 dvh, completa = pantalla menos 48 px). `useBottomSheet` gestiona el arrastre con Pointer Events, solo desde el tirador y la cabecera (`touch-action: none` ahí, el contenido conserva su scroll). Al soltar, si se lanzó (> 0,5 px/ms y sin pausa) va a la siguiente altura; si no, a la más cercana. Se anima la **altura**, no un `transform`, para que el contenido con scroll siempre quepa en lo visible. Las alturas están en el CSS y en el hook: si cambian, en los dos.
- **Resumen (*wrapped*)**: `<dialog>` nativo con `showModal` (foco y Escape gratis), diapositivas tipo stories (tercio izquierdo retrocede, resto avanza, flechas del teclado). Avance automático cada 6 s (`--slide-duration`): el temporizador es la animación CSS del relleno de la barra de progreso y `onAnimationEnd` pasa de diapositiva, así que pausar la animación pausa el avance (mantener pulsado o escribir en la diapositiva). Deslizar en horizontal cambia de diapositiva; con `prefers-reduced-motion` no hay avance automático. Diapositiva de ruta (`WrappedRoute`): `route` de `/api/stats` (paradas en orden con nombre, país y fecha; sin repetir la misma seguida, muestreadas a 400 como mucho) proyectadas en Mercator a un SVG, con la línea dibujándose sola (`pathLength=1`, lineal). Hasta 5 tramos numerados (`utils/routeChapters.ts`: cada país la primera vez que se llega; si todo es en un país, cada lugar) con leyenda "JUN 2026 · México" que aparece cuando la línea pasa por su punto. Solo se muestran las diapositivas con datos. Se abre desde el botón Resumen del dock, del año filtrado en la línea de tiempo o de todo. Contadores con `requestAnimationFrame`; todas las animaciones respetan `prefers-reduced-motion`.
- Fast Refresh: un archivo `.tsx` que exporta componentes no debe exportar también funciones/constantes (por eso `WrappedParts.tsx` va aparte de `wrappedSlides.tsx`).

### Búsqueda y geocodificación: Photon
- **Photon** (`photon.komoot.io`, datos de OSM), llamado **desde el front**. Elegido frente a Nominatim porque permite autocompletar mientras se escribe (Nominatim lo prohíbe por su política de uso).
- Búsqueda (`/api/`): debounce de 300 ms, mínimo 3 caracteres, `staleTime: Infinity`, peticiones obsoletas abortadas con el `signal` de TanStack. Al elegir resultado, el mapa encuadra su `extent` o hace zoom al punto.
- Geocodificación inversa (`/reverse`) al hacer clic para crear un lugar: rellena ciudad y país. Si falla o no hay resultado, no se muestra error (es solo una ayuda).
- Servicio gratuito de uso justo: no lanzar peticiones innecesarias. Si un día hiciera falta caché o control de cuota, pasarlo por el backend.

### Desarrollo
- `npm run dev` en `frontend\` → `http://localhost:5173`. El **proxy de Vite** (`server.proxy`: `/api` → `http://localhost:8080`) evita CORS en desarrollo.
- `npm run dev:remote`: el mismo front local, pero con el proxy apuntando al **backend del NUC** (datos y fotos reales, sin túnel ni backend local). Para cambios solo de frontend. La URL sale de `BACKEND_URL` en `frontend/.env.local` (ignorado por git). Con el backend local las fotos subidas desde Netlify no se ven, porque están en el disco del NUC.
- `npm run check` = `typecheck` (`tsc -b`; Vite **no** comprueba tipos) + `lint` + `format:check`. Pasarlo antes de cada commit; `npm run format` arregla el formato.
- Prettier: tabs, comillas dobles, punto y coma, `trailingComma: "all"`, `printWidth: 100`.
- Finales de línea **LF** (`"files.eol": "\n"` en el `settings.json` de VS Code; `.vscode/` está en `.gitignore`, así que es configuración local).
- `npm install` siempre **dentro de `frontend\`**: instalar en la raíz duplicó React ("Invalid hook call").
- Icono propio (diapositiva con chincheta amarilla): `public/favicon.svg`, `apple-touch-icon.png`, `icon-192/512.png` y `manifest.webmanifest`.

## Fotos
- ✅ Subida desde la web, lectura de EXIF (GPS y fecha), miniaturas y portada por visita.
- **Tres tamaños** (`PhotoResizer`, una sola decodificación): original intacto, **vista previa** (2048 px de lado mayor, para el visor) y **miniatura** (480 px, para la galería). Nunca se amplía una foto pequeña.
- La vista previa **no tiene columna**: su ruta se deriva del original (`<uuid>.jpg` → `<uuid>-preview.jpg`). Como dev y prod comparten BD pero no disco, cada entorno la genera al vuelo la primera vez que se pide si no existe (así también se cubren las fotos anteriores). Se escribe en un temporal y se mueve de forma atómica.
- El visor muestra la miniatura desenfocada mientras llega la vista previa y precarga la anterior y la siguiente. "Ver original" abre el archivo completo.
- En el móvil (`pointer: coarse`) hay dos botones: "Hacer foto" (`capture="environment"`) y "Elegir de la galería". `accept` se queda en `image/jpeg,image/png` a propósito: así iOS convierte los HEIC a JPEG.
- Las fotos hechas desde la web pueden llegar sin GPS en el EXIF: se deja `photo.geom` a `null` (no se inventa con la posición del lugar).
- Almacenamiento en **disco local** detrás de la interfaz `PhotoStorage` (`LocalPhotoStorage`): en dev `../uploads/photos`, en prod el volumen Docker `diario-photos` (`/data/photos`). Se podría cambiar a S3/MinIO sin tocar el resto.
- Las fotos se sirven por el backend (`/api/photos/{id}/...`), así que también exigen sesión.

---

## Despliegue

Guía paso a paso (con cada comando explicado): **`docs/despliegue.md`**.

```
Navegador ──► <sitio>.netlify.app ──┬─ frontend (estático)
                                    └─ /api/* ──► https://nuc.<tailnet>.ts.net (Tailscale Funnel)
                                                    └─► 127.0.0.1:8090 ── diario-backend (Docker) ──► postgis-diario
```

- **Frontend en Netlify**: `netlify.toml` en la raíz (`base = "frontend"`). Al compilar, `frontend/scripts/netlifyRedirects.mjs` genera `dist/_redirects` con un proxy `/api/*` → `BACKEND_URL` (variable de entorno de Netlify, para no escribir la URL del NUC en el repo). Para el navegador todo es el mismo dominio: sin CORS y con la cookie de sesión funcionando. Cada `git push` a `main` redespliega. El distintivo "Powered by Netlify" está desactivado en *Project configuration → General*.
- **Backend en el NUC**: repo clonado en `~/servicios/diario-viajes-gis`; en `backend/`, `Dockerfile` (multi-stage: Maven → JRE, usuario sin privilegios, caché de `~/.m2`), `compose.yaml` (servicio `diario-backend`, `env_file: .env`, volumen `diario-photos`, red externa `backend`, puerto solo en `127.0.0.1:8090`) y `.env` (no versionado). Actualizar: `git pull` + `docker compose up -d --build`.
- **Tailscale Funnel** publica `127.0.0.1:8090` en `https://nuc.<tailnet>.ts.net` (443). Los demás servicios del NUC en Tailscale (10000, 8443) siguen solo para la tailnet.
- Subidas por el proxy de Netlify comprobadas con una foto de 20,3 MB desde el móvil con datos (dic 2026): sin problema. El límite real es el del backend (25 MB por archivo).

### Copias de seguridad
- Las hace el script `~/backups/backup-postgres.sh` del NUC (crontab de `borja`, cada noche a las 3:10), compartido con los otros servicios del NUC. Avisa a Uptime Kuma y por Telegram si todo va bien.
- Del diario guarda:
  - **Base de datos:** `pg_dump` de `diario_viajes` → `~/backups/postgres/diario-AAAA-MM-DD.sql.gz`. Se rota a 14 días, en local y en Drive.
  - **Fotos:** copia incremental del volumen `backend_diario-photos` (Compose antepone el nombre de la carpeta) → `~/backups/diario-photos`. Sin rotación: una foto borrada en la app se queda en la copia.
  - **Configuración:** los `.env` de `postgis-diario` y del backend, y el `docker-compose.yml` de la BD, dentro de `~/backups/config/config-AAAA-MM-DD.tar.gz`.
- Todo se sube cifrado a Google Drive con `rclone` (remoto `gdrive-crypt`: carpetas `postgres`, `config` y `diario-photos`).
- Pendiente: probar una restauración en una base temporal.

---

## Plan de trabajo (por fases)

1. **Infraestructura:** ✅ PostGIS en el NUC funcionando.
2. **Base de datos:** ✅ esquema v1 (`place`, `visit`, `photo`) diseñado por Borja, revisado con Claude y probado en pgAdmin (restricciones verificadas).
3. **Backend:** ✅ CRUD de lugares, visitas y viajes, fotos (EXIF, miniaturas, portada), importación de viajes, casa, estadísticas del resumen, autenticación. Falta: tests con Testcontainers.
4. **Frontend:** ✅ mapa con chinchetas por viaje, fichas de lugar con visitas y fotos, búsqueda con Photon, importación de la Cronología de Google Maps, chips de filtro por viaje, línea de tiempo por años, resumen anual, login, sistema visual "Diapositiva".
5. **Despliegue:** ✅ backend en Docker en el NUC + Tailscale Funnel, frontend en Netlify (nov 2026). PWA: de momento solo manifest e iconos.
6. **Copias de seguridad:** ✅ base de datos, fotos y configuración en el backup nocturno del NUC, subido cifrado a Google Drive (dic 2026). Falta probar una restauración.
7. **Extras.**

---

## Convenciones

- Código y nombres de variables/tablas en **inglés**; documentación y comentarios explicativos en **español**.
- Cambios pequeños y commits frecuentes, con mensajes claros.
- Migraciones de base de datos con **Flyway**: `V<n>__<descripcion>.sql` (dos guiones bajos, versión única y creciente) en `backend/src/main/resources/db/migration/`. Se aplican solas al arrancar el backend y quedan registradas en `flyway_schema_history`. Regla: una migración ya aplicada no se edita nunca (Flyway compara checksums y no arrancaría); para cambiar el esquema se crea una nueva. Nada de `IF NOT EXISTS` en `CREATE TABLE`: si la tabla ya existe, debe fallar.
- No subir nunca al repositorio: `.env`, contraseñas, claves ni fotos reales.

## Decisiones tomadas / pendientes

**Tomadas**
- Stack: React + TS + OpenLayers / Spring Boot / PostgreSQL + PostGIS.
- Todo alojado en el NUC propio, con Docker.
- Base de datos independiente para este proyecto.
- Borja programa; Claude supervisa.
- Modelo de datos v1: `place` / `visit` / `photo` (detalle en la sección "Modelo de datos").
- Errores de la API con `ProblemDetail` y un `@RestControllerAdvice` por clases base.
- Frontend: Vite + React 19 + TS, TanStack Query para el estado del servidor, CSS Modules con el sistema visual "Diapositiva" (hecho con `impeccable`).
- Búsqueda y geocodificación inversa con Photon, llamado desde el front.
- Fechas imprecisas: fecha única + precisión (`DAY` / `MONTH` / `YEAR`).
- Wishlist y favoritos como booleanos en `place`.
- Portada de visita con `is_cover` + índice único parcial; el cambio de portada lo gestiona el backend.
- Backend: Java 21, Spring Boot 4.2, Maven. Migraciones con Flyway (esquema en V8).
- Configuración por perfiles (`dev` por defecto, `prod` para el NUC) y contraseña siempre por variable de entorno.
- Backend organizado por funcionalidad; Lombok sí (sin `@Data` en entidades); servicios sin interfaz; DTOs como `record`; relaciones `LAZY`.
- API con rutas mixtas (anidadas para crear/listar hijos, planas por id para el resto).
- Viajes (`trip`) con chincheta propia (color + forma); visitas sin viaje permitidas.
- Kilómetros del resumen: ida y vuelta desde casa por viaje (tabla `home`).
- Importación de la Cronología de Google procesada en el navegador; al backend solo llega el resultado.
- Fotos en disco local del NUC (volumen Docker) tras la interfaz `PhotoStorage`.
- Autenticación: un usuario, sesión por cookie + CSRF, credenciales por variables de entorno.
- Despliegue: frontend en Netlify con proxy `/api`, backend y BD en el NUC, backend publicado con Tailscale Funnel.

**Pendientes**
- PWA vs React Native.
- `tag` (etiquetas).
- Cómo modelar viajes largos con varias estancias.
- Autenticación para varias personas (hoy, un único usuario).