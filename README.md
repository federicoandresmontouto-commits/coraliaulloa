# Coralia · sitio web

Sitio estático: HTML, CSS y JavaScript sin dependencias. Se puede subir tal cual a GitHub y publicar con GitHub Pages o Cloudflare Pages.

## Estructura

- `index.html`: todas las secciones (inicio, sobre mí, espacios, turnos, contacto)
- `css/styles.css`: paleta, tipografías (Cormorant Garamond e Inter) y formas
- `js/config.js`: datos editables (email, horarios, turnos ocupados, endpoint de formularios)
- `js/main.js`: lógica de turnos y formularios
- `assets/coralia.jpg`: foto de Coralia

## Publicar

1. Crear un repositorio nuevo en GitHub y subir los archivos de esta carpeta.
2. En el repositorio: Settings → Pages → Deploy from a branch → `main` / `(root)`.
3. Al rato queda publicado en `https://TU-USUARIO.github.io/NOMBRE-DEL-REPO/`.

## Configurar antes de publicar

Abrí `js/config.js` y completá:

- `email`: el correo donde llegan los mensajes.
- `formEndpoint`: en formspree.io se crea un formulario gratis y se pega la URL. Sin eso, los formularios abren el correo con el mensaje listo.
- `dayStart`, `dayEnd`, `workDays`, `slotMinutes`: horarios de atención.
- `blocked`: horarios ocupados o no disponibles, en formato `"AAAA-MM-DD HH:MM"`.

También conviene revisar el texto de "Colegiales" en el pie y en la sección de espacios, y confirmar la dirección exacta del consultorio.

## Limitaciones de esta versión

- La disponibilidad se mantiene a mano en `blocked`. Si una pacienta reserva, hay que agregar ese horario ahí, o conectar una agenda real.
- No hay login de pacientes. Para que cada paciente vea y reprograme su turno, hace falta un backend o una agenda con cuentas (por ejemplo Cal.com, Calendly o un sistema de turnos para psicólogos).
- Los formularios no guardan datos en el sitio: el envío depende de `formEndpoint` o del correo.
