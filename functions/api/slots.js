import { json, nowKeyBA } from "../_lib/util.js";
import { readSession } from "../_lib/auth.js";
import { availability } from "../_lib/data.js";

// Turnos libres y los turnos propios de la paciente que tiene sesión.
export async function onRequestGet({ request, env }) {
  const pid = await readSession(request, env.SESSION_SECRET);
  if (!pid) return json({ error: "unauthorized" }, 401);

  const patient = await env.DB.prepare("SELECT name FROM patients WHERE id = ? AND active = 1").bind(pid).first();
  if (!patient) return json({ error: "unauthorized" }, 401);

  const days = await availability(env);
  const { results: mine } = await env.DB.prepare(
    "SELECT slot, modality FROM bookings WHERE patient_id = ? AND status = 'active' AND slot >= ? ORDER BY slot"
  )
    .bind(pid, nowKeyBA())
    .all();

  return json({ name: patient.name, days, mine });
}
