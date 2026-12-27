// Sesiones de pacientes y de administración (cookies firmadas con SESSION_SECRET).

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

// Firma "cuerpo.exp" y devuelve "cuerpo.exp.firma".
async function signBody(body, secret) {
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", await hmacKey(secret), new TextEncoder().encode(body)));
  return `${body}.${b64urlFromBytes(sig)}`;
}

// Verifica "cuerpo.exp.firma" y devuelve el cuerpo ("id" o "admin") si es válido y no venció.
async function verifyBody(token, secret) {
  if (!token || !secret) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [id, exp, sig] = parts;
  if (Number(exp) < Date.now() / 1000) return null;
  const ok = await crypto.subtle.verify("HMAC", await hmacKey(secret), b64urlBytes(sig), new TextEncoder().encode(`${id}.${exp}`));
  return ok ? id : null;
}

const SESSION_HOURS = 8;

// ---- Pacientes ----

export async function signSession(patientId, secret) {
  const exp = Math.floor(Date.now() / 1000) + SESSION_HOURS * 3600;
  return signBody(`${patientId}.${exp}`, secret);
}

// Devuelve el id de la paciente si la sesión es válida, o null.
export async function readSession(request, secret) {
  const id = await verifyBody(getCookie(request, "cor_s"), secret);
  return id && id !== "admin" ? Number(id) : null;
}

export function sessionCookie(token) {
  return `cor_s=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_HOURS * 3600}`;
}
export function clearCookie() {
  return "cor_s=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0";
}

// ---- Administración (contraseña en ADMIN_PASSWORD) ----

async function sha256Bytes(text) {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
}

// Comparación en tiempo constante de dos contraseñas (se comparan sus hashes).
export async function passwordMatches(given, expected) {
  if (typeof given !== "string" || !expected) return false;
  const a = await sha256Bytes(given);
  const b = await sha256Bytes(expected);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

export async function adminToken(secret) {
  const exp = Math.floor(Date.now() / 1000) + SESSION_HOURS * 3600;
  return signBody(`admin.${exp}`, secret);
}

export function adminCookie(token) {
  return `cor_a=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_HOURS * 3600}`;
}
export function clearAdminCookie() {
  return "cor_a=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0";
}

// Verdadero si la cookie de administración es válida.
export async function isAdmin(request, env) {
  const id = await verifyBody(getCookie(request, "cor_a"), env.SESSION_SECRET);
  return id === "admin";
}
