import { json } from "../../_lib/util.js";
import { isAdmin } from "../../_lib/auth.js";

// Horarios bloqueados (vacaciones, feriados, reuniones).
const SLOT_FORMAT = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/;

export async function onRequestGet({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ error: "unauthorized" }, 401);
  const { results } = await env.DB.prepare("SELECT slot, reason FROM blocks ORDER BY slot").all();
  return json({ blocks: results });
}

export async function onRequestPost({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ error: "unauthorized" }, 401);
  const body = await request.json().catch(() => ({}));
  if (!SLOT_FORMAT.test(body.slot || "")) return json({ error: "bad_slot" }, 400);
  await env.DB.prepare("INSERT OR REPLACE INTO blocks (slot, reason) VALUES (?, ?)")
    .bind(body.slot, String(body.reason || "").slice(0, 120))
    .run();
  return json({ ok: true }, 201);
}

export async function onRequestDelete({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ error: "unauthorized" }, 401);
  const slot = new URL(request.url).searchParams.get("slot") || "";
  if (!SLOT_FORMAT.test(slot)) return json({ error: "bad_slot" }, 400);
  await env.DB.prepare("DELETE FROM blocks WHERE slot = ?").bind(slot).run();
  return json({ ok: true });
}
