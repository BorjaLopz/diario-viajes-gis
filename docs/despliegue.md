# Despliegue: backend en el NUC + frontend en Netlify

```
Navegador ──► tu-sitio.netlify.app ──┬─ frontend (archivos estáticos)
                                     └─ /api/* ──► https://nuc.<tailnet>.ts.net  (Tailscale Funnel)
                                                     └─► 127.0.0.1:8090 ── diario-backend (Docker)
                                                                             └─► postgis-diario (red "backend")
```

- El navegador solo habla con Netlify. Netlify reenvía `/api/*` al NUC, así que para el navegador todo es el mismo dominio: no hace falta CORS y la cookie de sesión funciona.
- Del NUC solo se publica el backend, y con login. La base de datos sigue sin exponerse.
- Tiempo estimado: 45–60 minutos la primera vez.

---

## 0. Antes de empezar: probar el login en local (5 min)

El backend ahora **exige usuario y contraseña**. Sin las variables `APP_USERNAME` y `APP_PASSWORD` no arranca.

1. **Elige una contraseña larga.** Al publicarlo, cualquiera podrá intentar entrar. El backend bloquea el login 15 minutos tras 5 fallos, pero una contraseña de 16 caracteres o más es tu verdadera protección. Una frase de 4–5 palabras aleatorias vale.

2. En la terminal del backend, en `backend\`, con el túnel SSH abierto como siempre:

   ```powershell
   # Contraseña de la BD, como hasta ahora
   $secure = Read-Host "Contraseña BD" -AsSecureString
   $env:DB_PASSWORD = [System.Net.NetworkCredential]::new("", $secure).Password

   # Nuevo: usuario y contraseña de la web
   $env:APP_USERNAME = "borja"
   $secure = Read-Host "Contraseña de la web" -AsSecureString
   $env:APP_PASSWORD = [System.Net.NetworkCredential]::new("", $secure).Password

   .\mvnw.cmd spring-boot:run
   ```

3. Abre `http://localhost:5173`. Debe salir la pantalla de login; entra con tus credenciales. El botón de salir es el icono que hay junto a "Importar viajes".

> **Postman:** ahora las peticiones necesitan sesión. Haz primero `GET /api/auth/me` para recibir la cookie `XSRF-TOKEN`. Después haz `POST /api/auth/login` con `{"username": "...", "password": "..."}` y la cabecera `X-XSRF-TOKEN` con el valor de esa cookie. Postman guarda las cookies solo; las peticiones que modifican algo (POST, PUT, DELETE) siempre necesitan la cabecera `X-XSRF-TOKEN`.

---

## 1. Subir el código a GitHub (5 min)

Netlify y el NUC sacan el código del repositorio. En la raíz del proyecto:

```powershell
# Quita del índice las capturas de mis pruebas (ya están en .gitignore, pero se habían añadido)
git rm -r --cached --quiet .playwright-mcp frontend/.impeccable
git status          # revisa que no haya ningún .env ni fotos
git add .
git commit -m "Autenticación, línea de tiempo, resumen anual y despliegue"
git push
```

> Puedes repartirlo en varios commits si prefieres; lo importante es que acabe en `main` en GitHub.

---

## 2. Backend en el NUC (20–30 min)

Conéctate al NUC:

```powershell
ssh borja@192.168.1.200
```

Todos los comandos de esta sección son **dentro del NUC**.

### 2.1 Descargar el código

```bash
cd ~/servicios
git clone https://github.com/BorjaLopz/diario-viajes-gis.git
cd diario-viajes-gis/backend
```

- `git clone` descarga el repositorio en `~/servicios/diario-viajes-gis`.
- Si el repo es privado, te pedirá usuario y un *token* de GitHub (no tu contraseña). Créalo en GitHub → Settings → Developer settings → Personal access tokens, con permiso de lectura del repo.

### 2.2 Crear el `.env` con las credenciales

```bash
cp .env.example .env
nano .env
```

- `cp` copia la plantilla; `nano` es un editor de texto en la terminal.
- Rellena los valores:
  - `DB_PASSWORD`: la misma que hay en `~/servicios/postgis-diario/.env`.
  - `APP_USERNAME` y `APP_PASSWORD`: las de la web.
- Guarda con `Ctrl+O` y `Enter`, y sal con `Ctrl+X`.

```bash
chmod 600 .env
```

`chmod 600` hace que solo tu usuario pueda leer el archivo.

### 2.3 Comprobar la red y el puerto

```bash
docker network ls | grep backend
```

Debe aparecer una red llamada exactamente `backend`. Si se llama distinto (p. ej. `postgis-diario_backend`), cambia el nombre en `compose.yaml`: el de debajo de `networks:` al final del archivo y el del servicio.

```bash
sudo ss -ltnp | grep 8090
```

No debe salir nada: el puerto 8090 tiene que estar libre. Si ya lo usa otro servicio, cambia `8090` en `compose.yaml` y en el paso 3 por otro libre (p. ej. `8091`).

### 2.4 Construir y arrancar

```bash
docker compose up -d --build
```

- `--build` construye la imagen desde el `Dockerfile`: compila el proyecto con Maven dentro de Docker. La primera vez tarda unos minutos porque descarga las dependencias.
- `-d` lo deja corriendo en segundo plano.
- Con `restart: unless-stopped`, el contenedor se levanta solo si se reinicia el NUC.

```bash
docker compose logs -f
```

Muestra el log en vivo. Busca `Started DiarioViajesApplication`; sal con `Ctrl+C`, que no para el contenedor.

```bash
curl -i http://127.0.0.1:8090/api/auth/me
```

Debe responder `HTTP/1.1 401`. Es lo correcto: funciona y pide login.

### 2.5 Copiar las fotos que subiste en desarrollo

En desarrollo, las fotos se guardaron en tu PC (`uploads\photos`), pero la base de datos es la misma. Sin este paso, en producción saldrían fotos rotas.

1. **Desde tu PC**, en PowerShell, en la raíz del proyecto:

   ```powershell
   scp -r uploads\photos borja@192.168.1.200:~/fotos-diario
   ```

   `scp` copia archivos por SSH; `-r` copia la carpeta entera.

2. **En el NUC**:

   ```bash
   docker cp ~/fotos-diario/. diario-backend:/data/photos/
   docker exec -u root diario-backend chown -R app:app /data/photos
   rm -r ~/fotos-diario
   ```

   - `docker cp` mete los archivos en el volumen del contenedor.
   - `chown` hace que pertenezcan al usuario `app`, que es con el que corre el backend, para que pueda borrarlos o generar miniaturas.
   - `rm` borra la copia temporal.

> A partir de ahora, si subes fotos en desarrollo desde el PC, también se quedan en el PC. Lo cómodo es usar siempre la versión de Netlify para el uso real.

---

## 3. Publicar el backend con Tailscale Funnel (5–10 min)

Funnel da una URL pública con HTTPS (`https://nuc.<algo>.ts.net`) que llega al puerto 8090 del NUC, sin abrir puertos en el router.

En el NUC:

```bash
sudo tailscale serve status
```

Comprueba si ya publicas algo con Tailscale. Si sale "No serve config", adelante.

```bash
sudo tailscale funnel --bg 8090
```

- Publica `127.0.0.1:8090` en el puerto 443 (HTTPS) de tu nombre de Tailscale; `--bg` lo deja activo aunque cierres la sesión.
- La primera vez te dará un enlace para activar Funnel y los certificados HTTPS en la consola de Tailscale. Ábrelo, acéptalo y repite el comando.
- Si el paso anterior mostraba algo ya publicado en 443, usa `sudo tailscale funnel --bg --https=8443 8090`. Tu URL será entonces `https://nuc.<algo>.ts.net:8443`.

```bash
tailscale funnel status
```

Muestra la URL pública. **Apúntala**, p. ej. `https://nuc.tail1234.ts.net`.

Compruébalo desde tu PC, o desde el móvil con el WiFi apagado:

```powershell
curl.exe -i https://nuc.tail1234.ts.net/api/auth/me
```

Tiene que responder `401`. Puede tardar un minuto la primera vez, mientras se genera el certificado.

---

## 4. Frontend en Netlify (10 min)

1. Entra en [app.netlify.com](https://app.netlify.com) con tu cuenta de GitHub.
2. **Add new site → Import an existing project → GitHub** y elige `diario-viajes-gis`.
3. No toques la configuración de build: la lee del `netlify.toml` de la raíz (carpeta `frontend`, `npm run build`, publica `dist`).
4. **Antes de desplegar**, en **Environment variables**, añade:
   - Key: `BACKEND_URL`
   - Value: la URL del paso 3, sin barra final (p. ej. `https://nuc.tail1234.ts.net`).

   Si el despliegue arranca sin ella, fallará con el mensaje "Falta BACKEND_URL". Añádela y pulsa **Deploys → Trigger deploy**.
5. Deploy. Cuando termine, abre la URL `https://<nombre>.netlify.app`. En **Site configuration → Change site name** puedes cambiar el nombre.

Cada `git push` a `main` vuelve a desplegar el front automáticamente.

---

## 5. Comprobar que todo funciona

- [ ] La web de Netlify muestra el login.
- [ ] Con una contraseña incorrecta dice "Usuario o contraseña incorrectos".
- [ ] Al entrar se ven tus lugares, viajes y fotos.
- [ ] Puedes crear y borrar un lugar de prueba (comprueba que el token CSRF va bien).
- [ ] Subir una foto funciona. Si falla con fotos grandes, avísame: puede ser un límite del proxy de Netlify.
- [ ] Desde el móvil, con datos móviles (fuera de tu WiFi), también funciona.
- [ ] "Cerrar sesión" vuelve al login.

---

## Actualizar después de cambios

**Frontend:** `git push` y Netlify lo redespliega solo.

**Backend**, en el NUC:

```bash
cd ~/servicios/diario-viajes-gis
git pull
cd backend
docker compose up -d --build
```

`git pull` baja los cambios y `up --build` reconstruye la imagen y reinicia el contenedor. Las migraciones Flyway se aplican solas al arrancar.

> Al reiniciar el backend se cierran las sesiones abiertas: tendrás que volver a entrar.

## Comandos útiles en el NUC

| Para | Comando (en `~/servicios/diario-viajes-gis/backend`) |
|---|---|
| Ver si está corriendo | `docker compose ps` |
| Ver el log | `docker compose logs -f --tail 100` |
| Reiniciar | `docker compose restart` |
| Parar | `docker compose down` (las fotos se conservan en el volumen `diario-photos`) |
| Dejar de publicar | `sudo tailscale funnel --https=443 off` |

## Pendiente (no bloquea)

- Meter el volumen `diario-photos` en el backup nocturno del NUC, junto con la base de datos.
- Si un día quieres un dominio propio, Netlify lo permite en **Domain management**.
