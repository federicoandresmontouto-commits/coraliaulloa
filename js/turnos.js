(function () {
  const cfg = window.CORALIA_CONFIG;
  const $ = (sel) => document.querySelector(sel);

  const DAYS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
  const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  const pad = (n) => String(n).padStart(2, "0");
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const toMinutes = (hhmm) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };

  const gate = $("#gate");
  const gateForm = $("#gate-form");
  const gateStatus = $("#gate-status");
  const booking = $("#booking");
  const bookingForm = $("#booking-form");
  const daysBox = $("#days");
  const slotsBox = $("#slots");
  const slotInput = $("#slot-input");
  const bookingStatus = $("#booking-status");

  async function sha256Hex(text) {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  // Ingreso de paciente con código personal
  gateForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const code = $("#code").value.trim().toUpperCase();
    if (!code) { gateStatus.textContent = "Escribí tu código personal."; return; }
    if (!window.crypto || !crypto.subtle) {
      gateStatus.textContent = "Para validar el código, abrí el sitio desde su dirección web (https).";
      return;
    }
    const hash = await sha256Hex(code);
    if (cfg.accessHashes.includes(hash)) {
      gate.hidden = true;
      booking.hidden = false;
      renderDays();
      booking.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      gateStatus.textContent = "Ese código no es válido. Si todavía no sos paciente, escribime por WhatsApp.";
    }
  });

  // Turnos disponibles de un día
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
      btn.innerHTML = `<span>${DAYS[d.getDay()]}</span><strong>${d.getDate()}</strong><small>${MONTHS[d.getMonth()]}</small>`;
      btn.addEventListener("click", () => selectDay(d, btn));
      daysBox.appendChild(btn);
      count++;
    }
    if (!count) daysBox.innerHTML = '<p class="muted">Por ahora no hay días disponibles. Escribime por WhatsApp y coordinamos.</p>';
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
      b.addEventListener("click", () => {
        document.querySelectorAll(".slot").forEach((x) => x.classList.remove("selected"));
        b.classList.add("selected");
        slotInput.value = s.value;
      });
      slotsBox.appendChild(b);
    });
  }

  $("#first-slot").addEventListener("click", () => {
    const firstDay = document.querySelector(".day");
    if (!firstDay) return;
    firstDay.click();
    const firstSlot = document.querySelector(".slot");
    if (firstSlot) firstSlot.click();
  });

  function prettySlot(value) {
    const [day, time] = value.split(" ");
    const [y, m, d] = day.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    return `${DAYS[dt.getDay()]} ${d} de ${MONTHS[m - 1]} a las ${time} hs`;
  }

  async function send(data, subject) {
    if (cfg.formEndpoint) {
      const res = await fetch(cfg.formEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ ...data, _subject: subject })
      });
      if (!res.ok) throw new Error("send failed");
      return "sent";
    }
    const body = Object.entries(data).map(([k, v]) => `${k}: ${v}`).join("\n");
    window.location.href = `mailto:${cfg.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    return "mail";
  }

  bookingForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(bookingForm);
    const data = {};
    fd.forEach((v, k) => { data[k] = String(v).trim(); });
    if (!data.name || !data.email) { bookingStatus.textContent = "Completá nombre y email."; return; }
    if (!data.slot) { bookingStatus.textContent = "Elegí un día y un horario."; return; }
    data.modalidad = bookingForm.querySelector('input[name="modality"]:checked').value;
    data.turno = prettySlot(data.slot);
    bookingStatus.textContent = "Enviando...";
    try {
      const result = await send(data, `Turno de paciente: ${data.name}`);
      bookingStatus.textContent = result === "sent"
        ? `Gracias, ${data.name}. Recibí tu solicitud para ${data.turno}. Te escribo para confirmarla.`
        : "Se abrió tu correo con la solicitud lista para enviar.";
      if (result === "sent") bookingForm.reset();
    } catch (err) {
      bookingStatus.textContent = "Hubo un problema al enviar. Escribime por WhatsApp.";
    }
  });
})();
