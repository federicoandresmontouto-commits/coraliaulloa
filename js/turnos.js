(function () {
  const $ = (sel) => document.querySelector(sel);

  const DAYS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
  const DAYS_SHORT = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
  const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const MONTHS_SHORT = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

  const gateForm = $("#gate-form");
  const gateStatus = $("#gate-status");
  const bookingForm = $("#booking-form");
  const daysBox = $("#days");
  const slotsBox = $("#slots");
  const summary = $("#summary");
  const bookingStatus = $("#booking-status");
  const mineBox = $("#mine");

  let days = [];
  let chosenDay = null;
  let chosenSlot = null;

  async function api(path, method = "GET", body) {
    const res = await fetch(path, {
      method,
      credentials: "same-origin",
      headers: body ? { "content-type": "application/json" } : {},
      body: body ? JSON.stringify(body) : undefined
    });
    let data = {};
    try { data = await res.json(); } catch (e) { /* sin cuerpo */ }
    return { status: res.status, data };
  }

  function prettySlot(value) {
    const [date, time] = value.split(" ");
    const dt = new Date(date + "T12:00:00Z");
    return `${DAYS[dt.getUTCDay()]} ${dt.getUTCDate()} de ${MONTHS[dt.getUTCMonth()]}, ${time} hs`;
  }

  function modality() {
    return bookingForm.querySelector('input[name="modality"]:checked').value;
  }

  function showBooking() {
    gateForm.hidden = true;
    bookingForm.hidden = false;
  }

  function showGate() {
    bookingForm.hidden = true;
    gateForm.hidden = false;
  }

  async function load() {
    const r = await api("/api/slots");
    if (r.status === 401) { showGate(); return false; }
    if (r.status !== 200) { bookingStatus.textContent = "No pudimos cargar los horarios. Probá de nuevo."; return false; }
    days = r.data.days || [];
    showBooking();
    renderDays();
    renderMine(r.data.mine || []);
    chosenDay = null;
    chosenSlot = null;
    slotsBox.innerHTML = '<p class="muted">Elegí un día para ver los horarios.</p>';
    updateSummary();
    return true;
  }

  // Paso 01: ingreso con código personal
  gateForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const code = $("#code").value.trim();
    if (!code) { gateStatus.textContent = "Escribí tu código personal."; return; }
    gateStatus.textContent = "Validando...";
    const r = await api("/api/login", "POST", { code });
    if (r.status === 200) {
      gateStatus.textContent = "";
      $("#code").value = "";
      await load();
    } else {
      gateStatus.textContent = "Ese código no es válido. Si todavía no sos paciente, escribime por WhatsApp.";
    }
  });

  function renderDays() {
    daysBox.innerHTML = "";
    if (!days.length) {
      daysBox.innerHTML = '<p class="muted">Por ahora no hay días disponibles. Escribime por WhatsApp y coordinamos.</p>';
      return;
    }
    days.forEach((d) => {
      const dt = new Date(d.date + "T12:00:00Z");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "day";
      btn.innerHTML = `<span>${DAYS_SHORT[dt.getUTCDay()]}</span><strong>${dt.getUTCDate()}</strong><small>${MONTHS_SHORT[dt.getUTCMonth()]}</small>`;
      btn.addEventListener("click", () => selectDay(d, btn));
      daysBox.appendChild(btn);
    });
  }

  function selectDay(day, btn) {
    document.querySelectorAll(".day").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    chosenDay = day;
    chosenSlot = null;
    slotsBox.innerHTML = "";
    day.slots.forEach((s) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "slot";
      b.textContent = s.label;
      b.addEventListener("click", () => {
        document.querySelectorAll(".slot").forEach((x) => x.classList.remove("selected"));
        b.classList.add("selected");
        chosenSlot = s.value;
        updateSummary();
      });
      slotsBox.appendChild(b);
    });
    updateSummary();
  }

  function updateSummary() {
    if (chosenSlot) {
      summary.textContent = `${prettySlot(chosenSlot)} · ${modality()}`;
    } else if (chosenDay) {
      const dt = new Date(chosenDay.date + "T12:00:00Z");
      summary.textContent = `${DAYS[dt.getUTCDay()]} ${dt.getUTCDate()} · elegí un horario`;
    } else {
      summary.textContent = "Elegí un día y un horario.";
    }
  }

  function renderMine(mine) {
    if (!mine.length) { mineBox.innerHTML = ""; return; }
    const title = document.createElement("p");
    title.className = "eyebrow";
    title.textContent = "Tus próximos turnos";
    const list = document.createElement("ul");
    list.style.cssText = "margin:0;padding:0;list-style:none;display:grid;gap:0.6rem;font-family:var(--serif);font-size:1.3rem;color:var(--burgundy)";
    mine.forEach((m) => {
      const li = document.createElement("li");
      li.textContent = `${prettySlot(m.slot)} · ${m.modality}`;
      list.appendChild(li);
    });
    mineBox.innerHTML = "";
    mineBox.append(title, list);
  }

  $("#first-slot").addEventListener("click", () => {
    const firstDay = document.querySelector(".day");
    if (!firstDay) return;
    firstDay.click();
    const firstSlot = document.querySelector(".slot");
    if (firstSlot) firstSlot.click();
  });

  document.querySelectorAll('input[name="modality"]').forEach((r) => r.addEventListener("change", updateSummary));

  // Paso final: reservar
  bookingForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!chosenSlot) { bookingStatus.textContent = "Elegí un día y un horario."; return; }
    bookingStatus.textContent = "Reservando...";
    const r = await api("/api/book", "POST", { slot: chosenSlot, modality: modality() });
    if (r.status === 200) {
      const reserved = prettySlot(chosenSlot);
      await load();
      bookingStatus.textContent = `Listo. Reservaste el turno del ${reserved}.`;
    } else if (r.status === 409) {
      bookingStatus.textContent = "Ese horario ya no está disponible. Elegí otro.";
      await load();
    } else if (r.status === 401) {
      bookingStatus.textContent = "Tu sesión venció. Ingresá de nuevo con tu código.";
      showGate();
    } else {
      bookingStatus.textContent = "Hubo un problema al reservar. Escribime por WhatsApp.";
    }
  });

  // Si ya había una sesión activa, entra directo
  load();
})();
