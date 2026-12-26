/*
  Datos de Coralia. Editá este archivo para cambiar contacto, horarios o pacientes habilitados.
*/
window.CORALIA_CONFIG = {
  // Contacto para pacientes nuevas (WhatsApp, sin +, con código de país)
  whatsapp: "5491167562049",
  whatsappText: "Hola Coralia, quisiera consultar por un espacio de terapia.",

  email: "coraliaulloa@gmail.com",
  instagram: "https://www.instagram.com/Coralia_Ulloa/",

  // Pacientes habilitados para reservar. Cada uno recibe un código personal.
  // Acá va el SHA-256 de cada código (nunca el código en texto plano).
  // Para generarlo: echo -n "CODIGO-EN-MAYUSCULAS" | sha256sum
  // El código de prueba CORALIA-DEMO-2027 es solo para probar: borrarlo antes de publicar.
  accessHashes: [
    "1e58bc68798b7cedc3b02e6f82e47b8aedc3af6ba0e4ad38097fdd50f5eb63ec"
  ],

  // Servicio para recibir las solicitudes (por ejemplo Formspree). Si queda vacío,
  // la solicitud se envía abriendo el correo con el mensaje listo.
  formEndpoint: "",

  // Agenda
  slotMinutes: 50,
  workDays: [1, 2, 3, 4, 5],   // 0 domingo ... 6 sábado
  dayStart: "09:00",
  dayEnd: "19:00",
  daysAhead: 21,

  // Horarios no disponibles, formato "AAAA-MM-DD HH:MM"
  blocked: []
};
