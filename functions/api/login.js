import { json, sha256Hex, normalizeCode } from "../_lib/util.js";
import { signSession, sessionCookie } from "../_lib/auth.js";

// Ingreso de paciente con su código personal.
export async function onRequestPost({ request, env }) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "bad_request" }, 400);
  }
  const code = normalizeCode(body.code);
  if (code.length < 8) return json({ error: "invalid_code" }, 401);

  const hash = await sha256Hex(code);
  const patient = await env.DB.prepare("SELECT id, name FROM patients WHERE code_hash = ? AND active = 1")
    .bind(hash)
    .first();
  if (!patient) return json({ error: "invalid_code" }, 401);

  const token = await signSession(patient.id, env.SESSION_SECRET);
  return json({ ok: true, name: patient.name }, 200, { "set-cookie": sessionCookie(token) });
}
