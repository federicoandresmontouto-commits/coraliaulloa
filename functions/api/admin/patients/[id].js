import { json, newCode, normalizeCode, sha256Hex } from "../../../_lib/util.js";
import { isAdmin } from "../../../_lib/auth.js";

// Activar o revocar una paciente, o generar un código nuevo.
export async function onRequestPatch({ request, env, params }) {
  if (!(await isAdmin(request, env))) return json({ error: "unauthorized" }, 401);
  const id = Number(params.id);
  const body = await request.json().catch(() => ({}));

  if (body.regenerate) {
    const code = newCode();
    const hash = await sha256Hex(normalizeCode(code));
    await env.DB.prepare("UPDATE patients SET code_hash = ?, active = 1 WHERE id = ?").bind(hash, id).run();
    return json({ id, code });
  }
  if (typeof body.active === "boolean") {
    await env.DB.prepare("UPDATE patients SET active = ? WHERE id = ?").bind(body.active ? 1 : 0, id).run();
    return json({ ok: true });
  }
  return json({ error: "bad_request" }, 400);
}
