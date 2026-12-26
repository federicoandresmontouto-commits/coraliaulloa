# Coralia · sitio web

Sitio estático en varias páginas (HTML, CSS y JavaScript, sin dependencias). Se sube tal cual a GitHub y se publica con GitHub Pages o Cloudflare Pages.

## Páginas

- `index.html`: inicio
- `sobre.html`: sobre mí
- `espacios.html`: online y presencial en Colegiales
- `contacto.html`: pacientes nuevas, por WhatsApp, email e Instagram
- `turnos.html`: reserva solo para pacientes con código personal

## Estructura

- `css/styles.css`: paleta del logo y de las piezas, tipografías Cormorant Garamond e Inter, formas de arco
- `js/config.js`: datos editables (WhatsApp, email, Instagram, códigos de pacientes, horarios, turnos ocupados)
- `js/turnos.js`: ingreso con código y reserva de turnos
- `js/site.js`: enlaces de contacto y animación de entrada
- `assets/`: logos (extraídos de las piezas de Coralia), foto y fondos

## Publicar

1. Crear un repositorio en GitHub y subir los archivos (el contenido de la carpeta, no la carpeta misma).
2. Settings → Pages → Deploy from a branch → `main` / `(root)`.
3. Queda en `https://TU-USUARIO.github.io/NOMBRE-DEL-REPO/`.

Para Cloudflare Pages, conectá el repositorio y dejá el directorio de build vacío.

## Dar acceso a una paciente

La reserva se habilita con un código personal, que no se guarda en texto plano:

1. Elegí un código para la paciente, por ejemplo `MARIA-7K2P`, en mayúsculas.
2. Generá su huella en una terminal: `echo -n "MARIA-7K2P" | sha256sum`
3. Pegá solo la huella (el primer bloque de letras y números) en `accessHashes` de `js/config.js`.
4. Pasale el código a la paciente por WhatsApp.

Para revocar el acceso, borrá su huella de la lista.

**Importante:** antes de publicar, quitá la huella del código de prueba `CORALIA-DEMO-2027` que viene en `config.js`.

## Configurar antes de publicar

- `formEndpoint`: opcional. En formspree.io se crea un formulario gratis y se pega la URL. Sin eso, las solicitudes abren el correo con el mensaje listo.
- `dayStart`, `dayEnd`, `workDays`, `slotMinutes`: horarios de atención.
- `blocked`: horarios no disponibles, formato `"AAAA-MM-DD HH:MM"`.
- Confirmar la dirección exacta del consultorio en Colegiales (ahora dice solo "Colegiales, Buenos Aires").

## Limitaciones de esta versión

- El código no es una seguridad real: como es un sitio estático, quien conozca el código o revise el código fuente puede reservar. Sirve para que no se anote cualquiera, no para proteger datos clínicos.
- La disponibilidad se mantiene a mano en `blocked`. Si una paciente reserva, agregá ese horario allí, o conectá una agenda real.
- Para que cada paciente vea o reprograme su turno desde el sitio, hace falta un backend o una agenda con cuentas (por ejemplo Cal.com o Calendly).
- La verificación de códigos necesita abrir el sitio desde su dirección https (no desde un archivo local).
