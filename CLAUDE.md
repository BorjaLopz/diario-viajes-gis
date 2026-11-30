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
- Líneas de ruta entre lugares de un mismo viaje.
- Mapa de calor / zonas visitadas.
- Línea de tiempo con slider.
- Importar historial de Google Maps Timeline.
- Capas con datos de interés de la zona (POIs, Wikipedia cercana).
- Copias de seguridad de la base de datos y las fotos.
- **Resumen anual tipo *wrapped*** (estilo Spotify): lugares, países nuevos, kilómetros, mejor valorado... del año.
- Mover pines arrastrándolos (interacción `Modify` de OpenLayers).
- Pulido de la búsqueda: cerrar resultados con Escape o clic fuera, navegación con flechas.

---

## Stack

| Capa | Tecnología |
|---|---|
| Frontend | React + TypeScript + OpenLayers |
| Backend | Java 21 + Spring Boot 4.2 (API REST), Maven |
| Base de datos | PostgreSQL 17 + PostGIS 3.5 |
| Infraestructura | Docker / Docker Compose en un Intel NUC propio (Ubuntu Server 24.04) |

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
| **Producción** (NUC) | Backend como contenedor en la red `backend` → `jdbc:postgresql://postgis-diario:5432/diario_viajes` |

En producción **la base de datos no se expone**; solo se publicaría la web/API si se quiere acceso externo.

Credenciales y URLs siempre por **variables de entorno** (o perfiles `dev`/`prod` de Spring), nunca en el código.

Para administrar la base de datos en desarrollo: pgAdmin en el PC de Borja, a través del túnel.

---

## Modelo de datos (v1, diseñado por Borja y validado con datos de prueba)

Migraciones Flyway en `backend/src/main/resources/db/migration/` (`V1__create_table_place.sql`, `V2__create_table_visit.sql`, `V3__create_table_photo.sql`). `V1` incluye `CREATE EXTENSION IF NOT EXISTS postgis;` para que una BD vacía (p. ej. tests) funcione sin pasos manuales.

```
place 1 ──< N visit 1 ──< N photo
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
- Sin campo de nombre (el nombre lo tiene el lugar; agrupar por viaje será `trip`).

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

### Fuera de la v1 (se pueden añadir después sin romper nada)
- `trip` (viaje): columna opcional `trip_id` en `visit`.
- `tag` (etiquetas): tabla `tag` + tabla intermedia (relación N:M).

### Tareas para el backend derivadas del modelo
- Normalizar `visit_date` según `date_precision` antes de guardar (p. ej. `2014-08-15` + `MONTH` → `2014-08-01`). El usuario puede introducir solo año o año-mes; la BD nunca recibe fechas incompletas.
- Cambiar la portada en una única transacción: primero quitar `is_cover` a la actual de la visita y después marcar la nueva (en ese orden, por el índice único). Lógica en la capa de servicio, no con triggers.
- Al borrar una foto o una visita, borrar también los archivos del disco (original y miniatura).
- Alta de una foto con creación automática de lugar a partir del EXIF: crear `place`, `visit` y `photo` en una misma transacción.

## Backend

- Proyecto en `backend/`, generado con Spring Initializr. Paquete base `com.borjalopez.diarioviajes`.
- Dependencias: Spring Web MVC, Spring Data JPA, PostgreSQL Driver, Flyway (+ `flyway-database-postgresql`), Validation, `hibernate-spatial` y Lombok (estas dos añadidas a mano, sin versión: la gestiona el parent de Spring Boot; Lombok también declarado en `annotationProcessorPaths` del `maven-compiler-plugin`).
- IDE: VS Code con *Extension Pack for Java* y *Spring Boot Extension Pack*.
- Borja viene de JDBC en el trabajo; JPA/Hibernate es nuevo para él: explicar con ejemplos y comparando con JDBC.

### Estructura y convenciones de código
- **Paquetes por funcionalidad**: `place/`, `visit/`, `photo/` (pendiente), y `common/` para lo compartido. Dentro de cada uno: entidad, repositorio, servicio, controller, excepciones propias y subpaquete `dto/`. Dependencia circular `place` ↔ `visit` aceptada (`PlaceService` usa `VisitRepository` para comprobar visitas antes de borrar).
- **Entidades JPA**: Lombok `@Getter @Setter @NoArgsConstructor`, **nunca `@Data`** (equals/hashCode/toString con todos los campos da problemas con Hibernate). Nombres de campo en camelCase: Spring los traduce a snake_case solo.
- **Relaciones**: solo en el lado N (`@ManyToOne(fetch = FetchType.LAZY, optional = false)` + `@JoinColumn`), siempre `LAZY` (por defecto sería `EAGER`). Sin colecciones `@OneToMany` por ahora.
- **Tipos SQL ↔ Java**: `smallint` → `Short`; `char(2)` → `String` con `@JdbcTypeCode(SqlTypes.CHAR) @Column(length = 2)`; `geometry(Point, 4326)` → `org.locationtech.jts.geom.Point` (JTS, no geolatte); `date` → `LocalDate`; `timestamp` → `LocalDateTime`; `timestamptz` → `Instant`; columnas `text` + `CHECK` de valores fijos → enum con `@Enumerated(EnumType.STRING)`.
- **`created_at`**: `@CreationTimestamp @Column(updatable = false)`. Hibernate inserta todas las columnas, así que los `DEFAULT` de la BD no se aplican: los booleanos `NOT NULL DEFAULT false` se mapean como `boolean` primitivo.
- **Repositorios**: interfaces que extienden `JpaRepository<Entidad, Long>`; consultas por nombre de método (*derived queries*) y `@Query` nativa para lo espacial.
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
  - `DataIntegrityViolationException` → **409** con mensaje genérico; el detalle va al log (`log.warn`), nunca al cliente.
- Una excepción nueva solo necesita extender la base adecuada; no se toca el handler.
- Mensajes de Bean Validation en **español** (los ve el usuario). `@PastOrPresent` en `visitDate`.

### API REST (estado actual)
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/places` | Listar lugares |
| GET | `/api/places/{id}` | Ver un lugar |
| POST | `/api/places` | Crear lugar |
| PUT | `/api/places/{id}` | Actualizar lugar (reemplazo completo) |
| DELETE | `/api/places/{id}` | Borrar lugar |
| GET | `/api/places/{placeId}/visits` | Visitas de un lugar (más recientes primero) |
| POST | `/api/places/{placeId}/visits` | Crear visita en un lugar |
| GET | `/api/visits/{id}` | Ver una visita |
| PUT | `/api/visits/{id}` | Actualizar visita |
| DELETE | `/api/visits/{id}` | Borrar visita |

Diseño de rutas: lo que depende de un padre se crea y lista anidado (`/api/places/{placeId}/visits`); una vez creado, se accede por su propio id (`/api/visits/{id}`). Una visita no se puede mover de lugar con `PUT`.

Pruebas manuales con **Postman**.

### Configuración (`src/main/resources/`)
- `application.yaml`: común. `spring.profiles.default: dev`, usuario `diario`, contraseña por `${DB_PASSWORD}`, `jpa.hibernate.ddl-auto: validate` (el esquema es de Flyway, Hibernate solo valida), `jpa.open-in-view: false`, `spring.mvc.problemdetails.enabled: true`, subidas de hasta 25 MB (`spring.servlet.multipart`). **Sin `hibernate.jdbc.time_zone`**: esa propiedad desplazaba también los `LocalDateTime` (p. ej. `photo.taken_at`, hora local del EXIF sin zona) al convertirlos a UTC. Los `timestamptz` se guardan bien sin ella. Tampoco se pone la JVM en UTC: `@PastOrPresent` usa su reloj y rechazaría "hoy" de madrugada.
- `app.photos.dir`: carpeta de las fotos (`PhotoStorageProperties`, validada al arrancar). En dev, `../uploads/photos` (en `.gitignore`); en prod, variable de entorno apuntando al volumen Docker.
- `application-dev.yaml`: URL por el túnel (`localhost:5433`) y log de SQL de Hibernate.
- `application-prod.yaml`: pendiente (fase de despliegue; se activará con `SPRING_PROFILES_ACTIVE=prod`).
- YAML se indenta con **espacios** (2), nunca tabs: excepción a la convención general.

### Arrancar en desarrollo (Windows)
1. **Terminal del túnel** (dejarla abierta): `ssh -L 5433:localhost:5433 borja@192.168.1.200`.
   Comprobar desde otra terminal: `Test-NetConnection localhost -Port 5433` → `TcpTestSucceeded : True`.
2. **Terminal del PC**, en `backend\`, cargar la contraseña sin que quede en el historial de PowerShell:
   ```powershell
   $secure = Read-Host "Contraseña BD" -AsSecureString
   $env:DB_PASSWORD = [System.Net.NetworkCredential]::new("", $secure).Password
   ```
   La variable solo vive en esa terminal.
3. En la misma terminal: `.\mvnw.cmd spring-boot:run`. Correcto si aparece `Successfully applied N migrations` (o `Schema "public" is up to date`) y `Started DiarioViajesApplication`. Parar con `Ctrl+C`.
- `.\mvnw.cmd compile` compila sin arrancar. `test` y `package` ejecutan el test `contextLoads`, que necesita BD (pendiente de resolver con Testcontainers).

### Pendiente en el backend (por orden)
1. **`photo`** (en curso): entidad, subida con EXIF, miniaturas, almacenamiento tras una interfaz, cambio de portada.
2. Endpoint de estadísticas por año para el *wrapped* (`/api/stats/{year}`, distancias con `ST_Distance`).
3. Tests con Testcontainers + imagen PostGIS, `.env` local para no cargar la contraseña a mano en cada terminal.
4. Opcional: endpoint GeoJSON (hoy el front pinta desde `GET /api/places`, no hace falta). CORS: no hace falta en desarrollo (proxy de Vite); en producción, servir front y API desde el mismo origen.

## Frontend

- Proyecto en `frontend/`, creado con Vite. **Vite 8 + React 19 + TypeScript 6**, npm (Node 24).
- Dependencias: `ol` (OpenLayers), `@tanstack/react-query` (+ devtools en desarrollo), Prettier + `eslint-config-prettier`.
- **Estilos**: CSS Modules (`Xxx.module.css` junto al componente; compartidos en `styles/`: `form.module.css`, `buttons.module.css`). Estilo de momento **solo funcional**: el lavado de cara se hará más adelante con `impeccable`. Ojo: Vite tipa los módulos CSS como `Record<string, string>`, así que una clase inexistente no da error de tipos (sale `undefined`): buscar el nombre antiguo al renombrar clases.

### Estructura (`src/`)
| Carpeta | Contenido |
|---|---|
| `api/` | Llamadas HTTP. `client.ts` (`apiRequest`, `ApiError` con `status` y `fieldErrors`, `getFieldErrors`), `places.ts`, `visits.ts`, `photon.ts` |
| `hooks/` | Un hook por query/mutación (`usePlaces`, `useSavePlace`, `useDeletePlace`, `usePlaceVisits`, `useSaveVisit`, `useDeleteVisit`, `usePlaceSearch`, `useReverseGeocode`) y utilidades (`useDebouncedValue`) |
| `components/` | `MapView`, `SidePanel`, `PlacePanel`, `PlaceForm`, `VisitForm`, `VisitList`, `VisitItem`, `SearchBox` |
| `types/` | Tipos del dominio (`place`, `visit`, `geo`, `search`), espejo de los DTO del backend |
| `map/` | Estilos de OpenLayers (`pinStyles.ts`: favorito = estrella, wishlist = círculo hueco, seleccionado = más grande; pin provisional discontinuo) |
| `utils/` | Formato y conversión de fechas imprecisas (`formatVisitDate`, `visitDateInput`) |

### Convenciones y patrones
- **TanStack Query** para todo el estado del servidor. Claves jerárquicas (`["places"]`, `["places", id, "visits"]`). Hooks de alta/edición combinados (`useSaveXxx(id | null)`). Las mutaciones invalidan sus queries en `onSuccess` y **devuelven la promesa** para seguir en `isPending` hasta el refetch; **excepción**: si el refetch desmonta el componente que llamó a `mutate` (borrar el lugar abierto), no se espera, porque los callbacks de `mutate` no se ejecutan en componentes desmontados.
- **Estado de la UI** con uniones discriminadas (`PanelState` en `App`: `closed` / `view` / `edit` / `create`; `ItemMode` en `VisitItem`) en vez de varios booleanos. Se guarda el id y se deriva el objeto. `key` para reiniciar el estado de un formulario; sin `key` para conservarlo (al hacer clic en otro punto durante el alta solo cambian las coordenadas).
- **OpenLayers en React**: el mapa se crea en un `useEffect` con limpieza `setTarget(undefined)` (StrictMode monta dos veces). Datos por props; **órdenes por ref** (`MapViewHandle.flyTo` con `useImperativeHandle`). `fromLonLat`/`toLonLat`/`transformExtent` entre EPSG:4326 y EPSG:3857 (**primero la longitud**).
- **Formularios** controlados, errores por campo del 400 con `aria-invalid`. Confirmaciones de borrado dentro del panel, sin `confirm()` nativo.
- **Valores sugeridos derivados, no sincronizados con efectos**: en el alta, ciudad y país muestran la geocodificación inversa hasta que el usuario edita ese campo (`editedFields`); en la edición nunca se consulta.
- **Servicios externos adaptados a tipos propios**: `api/photon.ts` traduce el GeoJSON de Photon a `SearchResult`; el resto de la app no conoce su formato. Se llama con `fetch` directo (no `apiRequest`: su `Content-Type` provocaría un preflight CORS y su manejo de errores es el de nuestro backend).
- Fechas locales construidas por partes (evitar `new Date("2024-05-01")`, que es UTC). Nombres de país con `Intl.DisplayNames` y fechas con `Intl.DateTimeFormat` (en español).

### Búsqueda y geocodificación: Photon
- **Photon** (`photon.komoot.io`, datos de OSM), llamado **desde el front**. Elegido frente a Nominatim porque permite autocompletar mientras se escribe (Nominatim lo prohíbe por su política de uso).
- Búsqueda (`/api/`): debounce de 300 ms, mínimo 3 caracteres, `staleTime: Infinity`, peticiones obsoletas abortadas con el `signal` de TanStack. Al elegir resultado, el mapa encuadra su `extent` o hace zoom al punto.
- Geocodificación inversa (`/reverse`) al hacer clic para crear un lugar: rellena ciudad y país. Si falla o no hay resultado, no se muestra error (es solo una ayuda).
- Servicio gratuito de uso justo: no lanzar peticiones innecesarias. Si un día hiciera falta caché o control de cuota, pasarlo por el backend.

### Desarrollo
- `npm run dev` en `frontend\` → `http://localhost:5173`. El **proxy de Vite** (`server.proxy`: `/api` → `http://localhost:8080`) evita CORS en desarrollo.
- `npm run check` = `typecheck` (`tsc -b`; Vite **no** comprueba tipos) + `lint` + `format:check`. Pasarlo antes de cada commit; `npm run format` arregla el formato.
- Prettier: tabs, comillas dobles, punto y coma, `trailingComma: "all"`, `printWidth: 100`.
- Finales de línea **LF** (`"files.eol": "\n"` en el `settings.json` de VS Code; `.vscode/` está en `.gitignore`, así que es configuración local).
- `npm install` siempre **dentro de `frontend\`**: instalar en la raíz duplicó React ("Invalid hook call").

## Fotos

- Subida desde la web, lectura de EXIF (GPS y fecha) y generación de miniaturas.
- Almacenamiento propuesto para empezar: **disco local del NUC** (volumen Docker), detrás de una interfaz en el backend para poder cambiarlo luego a S3/MinIO sin reescribir. Pendiente de confirmar por Borja.

---

## Plan de trabajo (por fases)

1. **Infraestructura:** ✅ PostGIS en el NUC funcionando.
2. **Base de datos:** ✅ esquema v1 (`place`, `visit`, `photo`) diseñado por Borja, revisado con Claude y probado en pgAdmin (restricciones verificadas).
3. **Backend:** 🚧 proyecto creado, configurado y conectado a la BD con Flyway. ✅ CRUD de lugares y de visitas, ✅ manejo de errores con `ProblemDetail`. Falta: fotos (subida con EXIF y miniaturas), estadísticas.
4. **Frontend:** 🚧 ✅ mapa con pines (estilos por estado y encuadre inicial), ficha de lugar con visitas, alta/edición/borrado de lugares y de visitas (fechas imprecisas), pin provisional, búsqueda con Photon y autorrelleno de ciudad/país. Siguiente: **fotos** (galería y subida) y después **filtro por año**. Más adelante: lavado de cara con `impeccable`.
5. **Despliegue** en el NUC (contenedores en la red `backend`) y acceso desde el móvil como PWA.
6. **Extras** y copias de seguridad.

Pendiente a futuro: incluir la base `diario_viajes` y las fotos en el backup nocturno que ya existe en el NUC.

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
- Frontend: Vite + React 19 + TS, TanStack Query para el estado del servidor, CSS Modules (estética con `impeccable` más adelante).
- Búsqueda y geocodificación inversa con Photon, llamado desde el front.
- Fechas imprecisas: fecha única + precisión (`DAY` / `MONTH` / `YEAR`).
- Wishlist y favoritos como booleanos en `place`.
- Portada de visita con `is_cover` + índice único parcial; el cambio de portada lo gestiona el backend.
- Backend: Java 21, Spring Boot 4.2, Maven. Migraciones con Flyway (funcionando, esquema en v3).
- Configuración por perfiles (`dev` por defecto, `prod` para el NUC) y contraseña siempre por variable de entorno.
- Backend organizado por funcionalidad; Lombok sí (sin `@Data` en entidades); servicios sin interfaz; DTOs como `record`; relaciones `LAZY`.
- API con rutas mixtas (anidadas para crear/listar hijos, planas por id para el resto).

**Pendientes**
- PWA vs React Native.
- `trip` y `tag` (fuera de la v1).
- Almacenamiento de fotos (disco local vs S3/MinIO).
- Autenticación (uso personal vs compartido con otras personas).