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

---

## Stack

| Capa | Tecnología |
|---|---|
| Frontend | React + TypeScript + OpenLayers |
| Backend | Java Spring Boot (API REST) |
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

## Modelo de datos (BORRADOR: lo diseña Borja)

Solo orientativo. Borja escribe el esquema SQL y Claude lo revisa. Puntos a tener en cuenta:

- Entidades previstas: **lugar** (`place`), **foto** (`photo`), **etiqueta** (`tag`), y posiblemente **visita** (`visit`) si un mismo lugar se visita varias veces, y **viaje** (`trip`) para agrupar.
- Geometrías en **EPSG:4326** (`geometry(Point, 4326)`), con índice **GIST**.
- **Fechas imprecisas:** al registrar visitas antiguas puede que solo se conozca el año o el mes. Decidir cómo modelarlo (fecha + precisión, o rango).
- Las fotos pueden tener su propia posición y fecha (EXIF), distinta de la del lugar.
- Las fotos **no se guardan en la base de datos**: solo su ruta/metadatos.

## Fotos

- Subida desde la web, lectura de EXIF (GPS y fecha) y generación de miniaturas.
- Almacenamiento propuesto para empezar: **disco local del NUC** (volumen Docker), detrás de una interfaz en el backend para poder cambiarlo luego a S3/MinIO sin reescribir. Pendiente de confirmar por Borja.

---

## Plan de trabajo (por fases)

1. **Infraestructura:** ✅ PostGIS en el NUC funcionando.
2. **Base de datos:** esquema SQL (`place`, `photo`, ...) diseñado por Borja y revisado con Claude.
3. **Backend:** CRUD de lugares, subida de fotos con EXIF y miniaturas, endpoint GeoJSON.
4. **Frontend:** mapa con pines, panel de ficha y galería, formulario de alta.
5. **Despliegue** en el NUC (contenedores en la red `backend`) y acceso desde el móvil como PWA.
6. **Extras** y copias de seguridad.

Pendiente a futuro: incluir la base `diario_viajes` y las fotos en el backup nocturno que ya existe en el NUC.

---

## Convenciones

- Código y nombres de variables/tablas en **inglés**; documentación y comentarios explicativos en **español**.
- Cambios pequeños y commits frecuentes, con mensajes claros.
- Migraciones de base de datos versionadas (herramienta a decidir por Borja, p. ej. Flyway o Liquibase).
- No subir nunca al repositorio: `.env`, contraseñas, claves ni fotos reales.

## Decisiones tomadas / pendientes

**Tomadas**
- Stack: React + TS + OpenLayers / Spring Boot / PostgreSQL + PostGIS.
- Todo alojado en el NUC propio, con Docker.
- Base de datos independiente para este proyecto.
- Borja programa; Claude supervisa.

**Pendientes**
- PWA vs React Native.
- Modelo de datos definitivo (visitas, viajes, fechas imprecisas).
- Almacenamiento de fotos (disco local vs S3/MinIO).
- Herramienta de migraciones.
- Autenticación (uso personal vs compartido con otras personas).