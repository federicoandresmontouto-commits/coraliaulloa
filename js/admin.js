(function () {
  const $ = (sel) => document.querySelector(sel);
  const status = $("#adm-status");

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

  function el(tag, text, cls) {
    const n = document.createElement(tag);
    if (text !== undefined) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  }

  function button(label, onClick, cls = "adm-btn") {
    const b = el("button", label, cls);
    b.type = "button";
    b.addEventListener("click", onClick);
    return b;
  }

  function fmt(slot) {
    const [d, t] = slot.split(" ");
    const dt = new Date(d + "T12:00:00Z");
    const days = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
    return `${days[dt.getUTCDay()]} ${d.slice(8)}/${d.slice(5, 7)}/${d.slice(0, 4)} · ${t}`;
  }

  function showCode(name, code) {
    const box = $("#code-box");
    box.hidden = false;
    box.innerHTML = "";
    box.append(
      el("p", `Código de ${name}`, "eyebrow"),
      el("p", code, "code"),
      el("p", "Copialo y pasáselo por WhatsApp. No se vuelve a mostrar: si lo perdés, generá uno nuevo.", "fine")
    );
  }

  async function loadPatients() {
    const r = await api("/api/admin/patients");
    const list = $("#patients");
    list.innerHTML = "";
    if (r.status !== 200) { list.textContent = "No se pudieron cargar las pacientes."; return; }
    if (!r.data.patients.length) list.append(el("p", "Todavía no hay pacientes.", "muted"));
    r.data.patients.forEach((p) => {
      const row = el("div", null, "adm-row");
      const info = el("div");
      info.append(el("strong", p.name), el("span", [p.email, p.phone].filter(Boolean).join(" · ") || "sin contacto", "muted"));
      const tag = el("span", p.active ? "activa" : "revocada", p.active ? "tag ok" : "tag off");
      const actions = el("div", null, "adm-actions");
      actions.append(
        button("Nuevo código", async () => {
          if (!confirm(`¿Generar un código nuevo para ${p.name}? El anterior dejará de funcionar.`)) return;
          const rr = await api(`/api/admin/patients/${p.id}`, "PATCH", { regenerate: true });
          if (rr.status === 200) { showCode(p.name, rr.data.code); loadPatients(); }
        }),
        button(p.active ? "Revocar" : "Reactivar", async () => {
          const rr = await api(`/api/admin/patients/${p.id}`, "PATCH", { active: !p.active });
          if (rr.status === 200) loadPatients();
        })
      );
      row.append(info, tag, actions);
      list.append(row);
    });
  }

  async function loadBookings() {
    const r = await api("/api/admin/bookings");
    const list = $("#bookings");
    list.innerHTML = "";
    if (r.status !== 200) { list.textContent = "No se pudieron cargar los turnos."; return; }
    if (!r.data.bookings.length) list.append(el("p", "No hay turnos próximos.", "muted"));
    r.data.bookings.forEach((b) => {
      const row = el("div", null, "adm-row");
      const info = el("div");
      info.append(el("strong", b.name), el("span", `${fmt(b.slot)} · ${b.modality}`, "muted"));
      const actions = el("div", null, "adm-actions");
      actions.append(button("Cancelar", async () => {
        if (!confirm(`¿Cancelar el turno de ${b.name} (${fmt(b.slot)})?`)) return;
        const rr = await api(`/api/admin/bookings/${b.id}`, "DELETE");
        if (rr.status === 200) loadBookings();
      }));
      row.append(info, actions);
      list.append(row);
    });
  }

  async function loadBlocks() {
    const r = await api("/api/admin/blocks");
    const list = $("#blocks");
    list.innerHTML = "";
    if (r.status !== 200) { list.textContent = "No se pudieron cargar los bloqueos."; return; }
    if (!r.data.blocks.length) list.append(el("p", "No hay horarios bloqueados.", "muted"));
    r.data.blocks.forEach((b) => {
      const row = el("div", null, "adm-row");
      const info = el("div");
      info.append(el("strong", fmt(b.slot)), el("span", b.reason || "sin motivo", "muted"));
      const actions = el("div", null, "adm-actions");
      actions.append(button("Quitar bloqueo", async () => {
        const rr = await api(`/api/admin/blocks?slot=${encodeURIComponent(b.slot)}`, "DELETE");
        if (rr.status === 200) loadBlocks();
      }));
      row.append(info, actions);
      list.append(row);
    });
  }

  $("#new-patient").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const r = await api("/api/admin/patients", "POST", {
      name: f.get("name"), email: f.get("email"), phone: f.get("phone")
    });
    if (r.status === 201) {
      showCode(f.get("name"), r.data.code);
      e.currentTarget.reset();
      loadPatients();
    } else {
      status.textContent = "No se pudo crear la paciente.";
    }
  });

  $("#block-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const slot = String(f.get("when") || "").replace("T", " ");
    const r = await api("/api/admin/blocks", "POST", { slot, reason: f.get("reason") });
    if (r.status === 201) {
      e.currentTarget.reset();
      loadBlocks();
    } else {
      status.textContent = "No se pudo bloquear ese horario.";
    }
  });

  function showLogin() {
    $("#admin-login").hidden = false;
    $("#admin-main").hidden = true;
  }

  function showPanel() {
    $("#admin-login").hidden = true;
    $("#admin-main").hidden = false;
    loadPatients();
    loadBookings();
    loadBlocks();
  }

  $("#login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const r = await api("/api/admin/login", "POST", { password: String(f.get("password") || "") });
    if (r.status === 200) {
      e.currentTarget.reset();
      $("#login-status").textContent = "";
      showPanel();
    } else {
      $("#login-status").textContent = r.status === 401 ? "Contraseña incorrecta." : "No se pudo ingresar. Revisá la configuración.";
    }
  });

  // Si no hay cookie de administración válida, se pide la contraseña.
  api("/api/admin/patients").then((r) => (r.status === 401 ? showLogin() : showPanel()));
})();
