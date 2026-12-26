// Sesiones de pacientes (cookie firmada) y verificación del acceso de administración (Cloudflare Access).

export function b64urlBytes(s) {
  let t = s.replace(/-/g, "+").replace(/_/g, "/");
  while (t.length % 4) t += "=";
  const bin = atob(t);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

function b64urlFromBytes(bytes) {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function hmacKey(secret) {
  return crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

function getCookie(request, name) {
  const header = request.headers.get("cookie") || "";
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return v.join("=");
  }
  return null;
}

const SESSION_HOURS = 8;

export async function signSession(patientId, secret) {
  const exp = Math.floor(Date.now() / 1000) + SESSION_HOURS * 3600;
  const body = `${patientId}.${exp}`;
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", await hmacKey(secret), new TextEncoder().encode(body)));
  return `${body}.${b64urlFromBytes(sig)}`;
}

// Devuelve el id de la paciente si la sesión es válida, o null.
export async function readSession(request, secret) {
  if (!secret) return null;
  const token = getCookie(request, "cor_s");
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [id, exp, sig] = parts;
  if (Number(exp) < Date.now() / 1000) return null;
  const ok = await crypto.subtle.verify("HMAC", await hmacKey(secret), b64urlBytes(sig), new TextEncoder().encode(`${id}.${exp}`));
  return ok ? Number(id) : null;
}

export function sessionCookie(token) {
  return `cor_s=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_HOURS * 3600}`;
}
export function clearCookie() {
  return "cor_s=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0";
}

// ---- Cloudflare Access (administración) ----
let certCache = { at: 0, keys: [] };

async function accessKeys(team) {
  if (Date.now() - certCache.at > 3600 * 1000) {
    const res = await fetch(`https://${team}/cdn-cgi/access/certs`);
    const body = await res.json();
    certCache = { at: Date.now(), keys: body.keys || [] };
  }
  return certCache.keys;
}

// Verifica el token que Cloudflare Access envía con cada request autorizado.
export async function isAdmin(request, env) {
  const token = request.headers.get("Cf-Access-Jwt-Assertion");
  if (!token || !env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  try {
    const dec = new TextDecoder();
    const header = JSON.parse(dec.decode(b64urlBytes(parts[0])));
    const payload = JSON.parse(dec.decode(b64urlBytes(parts[1])));
    const jwk = (await accessKeys(env.ACCESS_TEAM_DOMAIN)).find((k) => k.kid === header.kid);
    if (!jwk) return false;
    const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    const ok = await crypto.subtle.verify(
      "RSASSA-PKCS1-v1_5",
      key,
      b64urlBytes(parts[2]),
      new TextEncoder().encode(`${parts[0]}.${parts[1]}`)
    );
    if (!ok) return false;
    if (payload.iss !== `https://${env.ACCESS_TEAM_DOMAIN}`) return false;
    const aud = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
    if (!aud.includes(env.ACCESS_AUD)) return false;
    return payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}
