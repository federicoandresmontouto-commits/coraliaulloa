import { json, MODALITIES } from "../_lib/util.js";
import { readSession } from "../_lib/auth.js";
import { availability } from "../_lib/data.js";

// Reserva de un turno por una paciente con sesión activa.
export async function onRequestPost({ request, env }) {
  const pid = await readSession(request, env.SESSION_SECRET);
  if (!pid) return json({ error: "unauthorized" }, 401);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "bad_request" }, 400);
  }
  const { slot, modality } = body;
  if (!MODALITIES.includes(modality)) return json({ error: "bad_modality" }, 400);

  // El servidor vuelve a verificar que el turno exista, esté libre y no esté bloqueado.
  const days = await availability(env);
  const valid = days.some((d) => d.slots.some((s) => s.value === slot));
  if (!valid) return json({ error: "slot_unavailable" }, 409);

  try {
    await env.DB.prepare("INSERT INTO bookings (patient_id, slot, modality, status) VALUES (?, ?, ?, 'active')")
      .bind(pid, slot, modality)
      .run();
  } catch (err) {
    // Índice único sobre turnos activos: si dos personas chocan, gana una sola.
    if (String(err.message).includes("UNIQUE")) return json({ error: "slot_unavailable" }, 409);
    throw err;
  }
  return json({ ok: true, slot });
}
