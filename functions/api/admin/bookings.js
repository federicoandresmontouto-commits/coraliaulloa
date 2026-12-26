import { json, nowKeyBA } from "../../_lib/util.js";
import { isAdmin } from "../../_lib/auth.js";

// Turnos activos y próximos, con el nombre de la paciente.
export async function onRequestGet({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ error: "unauthorized" }, 401);
  const { results } = await env.DB.prepare(
    `SELECT b.id, b.slot, b.modality, p.name
       FROM bookings b JOIN patients p ON p.id = b.patient_id
      WHERE b.status = 'active' AND b.slot >= ?
      ORDER BY b.slot`
  )
    .bind(nowKeyBA())
    .all();
  return json({ bookings: results });
}
