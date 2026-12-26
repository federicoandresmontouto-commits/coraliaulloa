import { json } from "../../../_lib/util.js";
import { isAdmin } from "../../../_lib/auth.js";

// Cancelar un turno. Queda el registro, pero el horario vuelve a estar libre.
export async function onRequestDelete({ request, env, params }) {
  if (!(await isAdmin(request, env))) return json({ error: "unauthorized" }, 401);
  await env.DB.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?").bind(Number(params.id)).run();
  return json({ ok: true });
}
