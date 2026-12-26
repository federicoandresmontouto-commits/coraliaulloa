import { json, newCode, normalizeCode, sha256Hex } from "../../_lib/util.js";
import { isAdmin } from "../../_lib/auth.js";

// Listado y alta de pacientes. Solo administración (Cloudflare Access).

export async function onRequestGet({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ error: "unauthorized" }, 401);
  const { results } = await env.DB.prepare(
    "SELECT id, name, email, phone, active, created_at FROM patients ORDER BY name"
  ).all();
  return json({ patients: results });
}

export async function onRequestPost({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ error: "unauthorized" }, 401);
  const body = await request.json().catch(() => null);
  if (!body || !String(body.name || "").trim()) return json({ error: "name_required" }, 400);

  const code = newCode();
  const hash = await sha256Hex(normalizeCode(code));
  const result = await env.DB.prepare(
    "INSERT INTO patients (name, email, phone, code_hash, active) VALUES (?, ?, ?, ?, 1)"
  )
    .bind(String(body.name).trim(), String(body.email || "").trim(), String(body.phone || "").trim(), hash)
    .run();

  // El código se devuelve una sola vez. En la base solo queda su huella.
  return json({ id: result.meta.last_row_id, code }, 201);
}
