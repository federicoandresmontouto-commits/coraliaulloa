// Consultas comunes a la base de datos D1.
import { freeSlots, nowKeyBA } from "./util.js";

export async function blockedSet(env) {
  const { results } = await env.DB.prepare("SELECT slot FROM blocks").all();
  return new Set(results.map((r) => r.slot));
}

export async function takenSet(env) {
  const { results } = await env.DB.prepare("SELECT slot FROM bookings WHERE status = 'active'").all();
  return new Set(results.map((r) => r.slot));
}

export async function availability(env) {
  return freeSlots(await blockedSet(env), await takenSet(env));
}

export function upcomingFrom() {
  return nowKeyBA();
}
