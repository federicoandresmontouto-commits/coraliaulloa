// Utilidades compartidas por las funciones del servidor.

// Horarios de atención. Esta es la única fuente de verdad del servidor.
export const SCHEDULE = {
  slotMinutes: 50,
  workDays: [1, 2, 3, 4, 5], // 0 domingo ... 6 sábado
  dayStart: "09:00",
  dayEnd: "19:00",
  daysAhead: 21,
};

export const MODALITIES = ["Online", "Presencial en Colegiales"];

export function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra },
  });
}

export async function sha256Hex(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Código sin ambigüedades (sin 0, O, 1, I). Se muestra como XXXX-XXXX-XX.
const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function newCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  let s = "";
  for (const b of bytes) s += ALPHA[b % ALPHA.length];
  return `${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8, 10)}`;
}

// Lo que se guarda y compara es siempre la forma normalizada, sin guiones ni espacios.
export function normalizeCode(code) {
  return String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

const pad = (n) => String(n).padStart(2, "0");

// Argentina no tiene horario de verano: UTC-3 fijo.
function baNow() {
  return new Date(Date.now() - 3 * 60 * 60 * 1000);
}
export function todayBA() {
  const d = baNow();
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}
export function nowKeyBA() {
  const d = baNow();
  return `${todayBA()} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}
function addDays(ymd, n) {
  const d = new Date(ymd + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export function weekday(ymd) {
  return new Date(ymd + "T12:00:00Z").getUTCDay();
}
function toMinutes(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

// Todos los turnos posibles de los próximos días, sin bloqueos ni reservas.
export function possibleSlots() {
  const now = nowKeyBA();
  const days = [];
  for (let i = 0; i <= SCHEDULE.daysAhead; i++) {
    const date = addDays(todayBA(), i);
    if (!SCHEDULE.workDays.includes(weekday(date))) continue;
    const slots = [];
    for (let t = toMinutes(SCHEDULE.dayStart); t + SCHEDULE.slotMinutes <= toMinutes(SCHEDULE.dayEnd); t += SCHEDULE.slotMinutes) {
      const label = `${pad(Math.floor(t / 60))}:${pad(t % 60)}`;
      const value = `${date} ${label}`;
      if (value <= now) continue; // ya pasó
      slots.push({ value, label });
    }
    if (slots.length) days.push({ date, slots });
  }
  return days;
}

// Turnos libres: descuenta bloqueos y reservas activas.
export function freeSlots(blocked, taken) {
  return possibleSlots()
    .map((d) => ({ date: d.date, slots: d.slots.filter((s) => !blocked.has(s.value) && !taken.has(s.value)) }))
    .filter((d) => d.slots.length);
}
