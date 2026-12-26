(function () {
  const cfg = window.CORALIA_CONFIG;
  const $ = (sel) => document.querySelector(sel);

  const DAYS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
  const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

  const pad = (n) => String(n).padStart(2, "0");
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const toMinutes = (hhmm) => {
    const [h, m] = hhmm.split(":").map(Number);
    return h * 60 + m;
  };

  // Email de contacto en el pie
  const footerMail = $("#footer-mail");
  if (footerMail) {
    footerMail.href = `mailto:${cfg.email}`;
    footerMail.textContent = cfg.email;
  }

  // Animación de entrada
  const revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.15 });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("in"));
  }

  // Turnos disponibles para un día
  function slotsFor(date) {
    if (!cfg.workDays.includes(date.getDay())) return [];
    const out = [];
    const start = toMinutes(cfg.dayStart);
    const end = toMinutes(cfg.dayEnd);
    const now = new Date();
    const key = ymd(date);

    for (let t = start; t + cfg.slotMinutes <= end; t += cfg.slotMinutes) {
      const label = `${pad(Math.floor(t / 60))}:${pad(t % 60)}`;
      const when = new Date(date.getFullYear(), date.getMonth(), date.getDate(), Math.floor(t / 60), t % 60);
      if (when <= now) continue;
      if (cfg.blocked.includes(`${key} ${label}`)) continue;
      out.push({ value: `${key} ${label}`, label });
    }
    return out;
  }

  const daysBox = $("#days");
  const slotsBox = $("#slots");
  const slotInput = $("#slot-input");
  const bookingStatus = $("#booking-status");

  function renderDays() {
    daysBox.innerHTML = "";
    let count = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 0; i <= cfg.daysAhead; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      if (!slotsFor(d).length) continue;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "day";
      btn.dataset.key = ymd(d);
      btn.innerHTML = `<span>${DAYS[d.getDay()]}</span><strong>${d.getDate()}</strong><small>${MONTHS[d.getMonth()]}</small>`;
      btn.addEventListener("click", () => selectDay(d, btn));
      daysBox.appendChild(btn);
      count++;
    }

    if (!count) {
      daysBox.innerHTML = '<p class="muted">Por ahora no hay días disponibles. Escribime y coordinamos.</p>';
    }
  }

  function selectDay(date, btn) {
    document.querySelectorAll(".day").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    slotInput.value = "";
    slotsBox.innerHTML = "";

    slotsFor(date).forEach((s) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "slot";
      b.textContent = s.label;
      b.dataset.value = s.value;
      b.addEventListener("click", () => {
        document.querySelectorAll(".slot").forEach((x) => x.classList.remove("selected"));
        b.classList.add("selected");
        slotInput.value = s.value;
      });
      slotsBox.appendChild(b);
    });
  }

  // Primer horario libre
  $("#first-slot").addEventListener("click", () => {
    const firstDay = document.querySelector(".day");
    if (!firstDay) return;
    firstDay.click();
    const firstSlot = document.querySelector(".slot");
    if (firstSlot) firstSlot.click();
  });

  // Envío: usa el endpoint si está configurado, si no abre el correo con el mensaje listo
  async function send(data, subject) {
    if (cfg.formEndpoint) {
      const res = await fetch(cfg.formEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ ...data, _subject: subject })
      });
      if (!res.ok) throw new Error("No se pudo enviar");
      return "sent";
    }
    const body = Object.entries(data).map(([k, v]) => `${k}: ${v}`).join("\n");
    window.location.href = `mailto:${cfg.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    return "mail";
  }

  function formData(form) {
    const out = {};
    new FormData(form).forEach((v, k) => { out[k] = String(v).trim(); });
    return out;
  }

  function prettySlot(value) {
    const [day, time] = value.split(" ");
    const [y, m, d] = day.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    return `${DAYS[dt.getDay()]} ${d} de ${MONTHS[m - 1]} a las ${time} hs`;
  }

  // Formulario de turnos
  $("#booking-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = formData(form);
    if (!data.name || !data.email) {
      bookingStatus.textContent = "Completá nombre y email para continuar.";
      return;
    }
    if (!data.slot) {
      bookingStatus.textContent = "Elegí un día y un horario.";
      return;
    }
    const modality = form.querySelector('input[name="modality"]:checked').value;
    const when = prettySlot(data.slot);
    data.modalidad = modality;
    data.turno = when;

    bookingStatus.textContent = "Enviando...";
    try {
      const result = await send(data, `Solicitud de turno: ${data.name}`);
      bookingStatus.textContent = result === "sent"
        ? `Gracias, ${data.name}. Recibí tu solicitud para ${when}. Te escribo para confirmarla.`
        : "Se abrió tu correo con la solicitud lista para enviar.";
      if (result === "sent") form.reset();
    } catch (err) {
      bookingStatus.textContent = "Hubo un problema al enviar. Probá de nuevo o escribime por email.";
    }
  });

  // Formulario de contacto
  $("#contact-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = formData(form);
    const status = $("#contact-status");
    if (!data.name || !data.email || !data.message) {
      status.textContent = "Completá nombre, email y mensaje.";
      return;
    }
    status.textContent = "Enviando...";
    try {
      const result = await send(data, `Consulta desde la web: ${data.name}`);
      status.textContent = result === "sent"
        ? "Gracias por escribirme. Te respondo con calma."
        : "Se abrió tu correo con el mensaje listo para enviar.";
      if (result === "sent") form.reset();
    } catch (err) {
      status.textContent = "Hubo un problema al enviar. Probá de nuevo más tarde.";
    }
  });

  renderDays();
})();
