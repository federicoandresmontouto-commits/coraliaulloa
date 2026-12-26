/*
  Configuración de Coralia.
  Editá este archivo para cambiar datos de contacto, horarios y turnos ocupados.
*/
window.CORALIA_CONFIG = {
  // Email donde llegan los mensajes y solicitudes
  email: "hola@tu-dominio.com",

  // Servicio para recibir formularios (por ejemplo Formspree, gratis).
  // Pegá acá la URL que te dan, tipo "https://formspree.io/f/xxxxxxx".
  // Si queda vacío, el formulario abre tu correo con el mensaje listo para enviar.
  formEndpoint: "",

  // Duración de cada sesión en minutos
  slotMinutes: 50,

  // Días laborables: 0 = domingo, 1 = lunes ... 6 = sábado
  workDays: [1, 2, 3, 4, 5],

  // Franja horaria de atención
  dayStart: "09:00",
  dayEnd: "19:00",

  // Cuántos días hacia adelante se pueden reservar
  daysAhead: 21,

  // Horarios que no están disponibles (ya ocupados o bloqueados).
  // Formato "AAAA-MM-DD HH:MM"
  blocked: [
    // "2027-01-04 10:00",
    // "2027-01-04 11:00"
  ]
};
