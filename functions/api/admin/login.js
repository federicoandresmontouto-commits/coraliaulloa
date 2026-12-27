import { json } from "../../_lib/util.js";
import { passwordMatches, adminToken, adminCookie } from "../../_lib/auth.js";

// Ingreso de la administración: compara la contraseña con ADMIN_PASSWORD y deja una cookie firmada.
export async function onRequestPost({ request, env }) {
  if (!env.ADMIN_PASSWORD || !env.SESSION_SECRET) return json({ error: "not_configured" }, 500);
  let body = {};
  try { body = await request.json(); } catch (e) { /* sin cuerpo */ }
  if (!(await passwordMatches(body.password, env.ADMIN_PASSWORD))) return json({ error: "invalid_password" }, 401);
  const token = await adminToken(env.SESSION_SECRET);
  return json({ ok: true }, 200, { "set-cookie": adminCookie(token) });
}
