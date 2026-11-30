# Imagen del backend en dos fases: se compila con Maven y solo el .jar pasa a la imagen final
# (más pequeña: sin Maven, sin JDK, sin el código fuente).

# --- Fase 1: compilar ---
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /build
COPY pom.xml .
COPY src src
# Los tests necesitan base de datos (pendiente de Testcontainers): se saltan aquí.
# La caché de ~/.m2 se conserva entre builds: las dependencias solo se descargan la primera vez
RUN --mount=type=cache,target=/root/.m2 mvn -B -q package -DskipTests

# --- Fase 2: ejecutar ---
FROM eclipse-temurin:21-jre
WORKDIR /app
# Usuario sin privilegios: si alguien encontrara un fallo en la app, no sería root
RUN groupadd --system app && useradd --system --gid app app \
	&& mkdir -p /data/photos && chown app:app /data/photos
COPY --from=build /build/target/*.jar app.jar
USER app
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
