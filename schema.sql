-- Esquema de la base D1 "coralia".
-- Aplicar una sola vez (ver README): npx wrangler d1 execute coralia --remote --file=schema.sql

CREATE TABLE IF NOT EXISTS patients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  code_hash TEXT NOT NULL UNIQUE,   -- SHA-256 del código; el código nunca se guarda
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS bookings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  patient_id INTEGER NOT NULL REFERENCES patients(id),
  slot TEXT NOT NULL,               -- "AAAA-MM-DD HH:MM" (hora de Buenos Aires)
  modality TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',  -- 'active' o 'cancelled'
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Un solo turno activo por horario: evita dobles reservas aunque dos pidan a la vez.
CREATE UNIQUE INDEX IF NOT EXISTS bookings_one_active_per_slot
  ON bookings(slot) WHERE status = 'active';

CREATE TABLE IF NOT EXISTS blocks (
  slot TEXT PRIMARY KEY,
  reason TEXT
);
