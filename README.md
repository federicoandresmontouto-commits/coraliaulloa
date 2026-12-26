# Coralia · sitio, turnos y administración

Todo vive en este repositorio de GitHub y se publica con Cloudflare Pages. No hay otros servicios.

## Qué hay

- **Sitio público**: `index.html`, `sobre.html`, `espacios.html`, `contacto.html`, `turnos.html`.
- **Turnos** (`/turnos.html` + `functions/api/`): ingreso con código personal, reserva de horarios libres.
- **Administración** (`/admin/`): crear pacientes, generar y revocar códigos, cancelar turnos y bloquear horarios.
- **Base de datos** (Cloudflare D1): definida en `schema.sql`.

## Cómo funcionan los códigos

- Cada paciente tiene un código personal (por ejemplo `K7MP-29QD-XA`).
- La base guarda solo la huella (SHA-256) del código. Si alguien lee la base, no ve los códigos.
- Coralia genera el código desde `/admin/`. Se muestra una sola vez: hay que copiarlo y mandarlo por WhatsApp.
- Revocar una paciente la desactiva. Generar un código nuevo invalida el anterior.
- Al ingresar, el servidor entrega una cookie firmada que dura 8 horas.

## Puesta en marcha (una sola vez)

### 1. GitHub

1. Crear un repositorio nuevo (por ejemplo `coralia-web`) y subir todo el contenido de esta carpeta.

### 2. Cloudflare Pages

1. Cloudflare → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**, y elegir el repositorio.
2. Build command: vacío. Build output directory: `/` (o vacío).
3. Guardar. Cada cambio en GitHub se publica solo.

### 3. Base de datos D1

1. Cloudflare → **Storage & Databases** → **D1** → **Create** → nombre `coralia`.
2. Copiar el **Database ID** y pegarlo en `wrangler.toml` (`database_id`), o cargarlo en Pages → Settings → Bindings.
3. Crear las tablas: en la base, pestaña **Console**, pegar el contenido de `schema.sql` y ejecutarlo.
4. En Pages → **Settings** → **Bindings** → agregar **D1 database** con nombre de variable `DB` y la base `coralia`.

### 4. Variables secretas

En Pages → **Settings** → **Environment variables** (marcar como *Encrypted*):

- `SESSION_SECRET`: una cadena larga y aleatoria, por ejemplo la salida de `openssl rand -hex 32`.
- `ACCESS_TEAM_DOMAIN`: el dominio de tu equipo en Access, por ejemplo `tu-equipo.cloudflareaccess.com`.
- `ACCESS_AUD`: el valor *Application Audience (AUD) Tag* de la aplicación de Access (paso 5).

Después de cargarlas, volver a desplegar el sitio.

### 5. Cloudflare Access (protege la administración)

1. Zero Trust → **Access** → **Applications** → **Add an application** → **Self-hosted**.
2. Dominio de la aplicación: tu dominio de Pages, con dos rutas: `/admin` y `/api/admin`. Agregar una segunda aplicación igual si Cloudflare lo pide.
3. Política: **Allow**, con *Emails* igual a `coraliaulloa@gmail.com` (y el tuyo). Método de ingreso: *One-time PIN* por email.
4. Copiar el **AUD** de la aplicación a `ACCESS_AUD`.

Cualquier otra persona que entre a `/admin` o `/api/admin` recibe la pantalla de Access y no puede pasar.

## Uso diario

- **Nueva paciente**: `/admin` → completar datos → copiar el código que aparece → enviarlo por WhatsApp.
- **Reemplazar un código perdido**: en la lista de pacientes, "Nuevo código".
- **Quitar acceso**: "Revocar".
- **Cancelar un turno**: en "Turnos próximos".
- **Bloquear un horario** (vacaciones, reuniones): en "Horarios bloqueados".

## Cambiar horarios

Editar `SCHEDULE` en `functions/_lib/util.js` (duración de cada turno, días, horario de inicio y fin, cuántos días hacia adelante se reserva). Subir el cambio a GitHub.

## Recomendaciones

- En Cloudflare → **Security** → **WAF** → **Rate limiting rules**, crear una regla para `/api/login` (por ejemplo, 10 intentos por minuto por IP). Así no se pueden probar códigos en serie.
- Los datos de pacientes son sensibles. Revisar con un profesional de salud mental qué información se guarda y por cuánto tiempo, y si corresponde informarlo en el sitio.

## Limitaciones honestas

- Esta versión no envía emails automáticos de confirmación: Coralia ve las reservas en `/admin`. Si se quiere, se agrega con un servicio de email transaccional.
- Las pacientes no pueden cancelar ni reprogramar su propio turno: lo hace Coralia desde `/admin`.
- No pude probar el despliegue contra tu cuenta de Cloudflare desde acá: conviene hacer el paso 3 y 5 con calma y, ante cualquier error, copiar el mensaje exacto para revisarlo.
