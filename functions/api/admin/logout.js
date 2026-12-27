import { json } from "../../_lib/util.js";
import { clearAdminCookie } from "../../_lib/auth.js";

export async function onRequestPost() {
  return json({ ok: true }, 200, { "set-cookie": clearAdminCookie() });
}
