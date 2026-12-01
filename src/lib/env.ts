import fs from 'node:fs';
import path from 'node:path';

// Lee el archivo .env de la carpeta del proyecto. Se vuelve a leer automáticamente
// cada vez que el archivo cambia, así no hace falta reiniciar el servidor.
const ENV_PATH = path.resolve(process.cwd(), '.env');
let cache: Record<string, string> = {};
let cacheMtime = -1;

function parse(text: string) {
  const out: Record<string, string> = {};
  for (const raw of text.replace(/^﻿/, '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const i = line.indexOf('=');
    if (i < 1) continue;
    const key = line.slice(0, i).trim();
    let val = line.slice(i + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) val = val.slice(1, -1);
    else val = val.replace(/\s+#.*$/, ''); // comentario al final de la línea
    out[key] = val;
  }
  return out;
}

function fileVars() {
  try {
    const m = fs.statSync(ENV_PATH).mtimeMs;
    if (m !== cacheMtime) {
      cache = parse(fs.readFileSync(ENV_PATH, 'utf8'));
      cacheMtime = m;
    }
  } catch {
    cache = {};
  }
  return cache;
}

/** Valor de una variable: primero el .env, luego las variables del sistema */
const get = (k: string, def = '') => (fileVars()[k] ?? process.env[k] ?? def).trim();

const list = (k: string) => get(k).split(/[,;\s]+/).map((e) => e.trim().toLowerCase()).filter(Boolean);

export const env = {
  get DB_HOST() { return get('DB_HOST', '127.0.0.1'); },
  get DB_PORT() { return Number(get('DB_PORT', '3306')); },
  get DB_USER() { return get('DB_USER', 'root'); },
  get DB_PASSWORD() { return get('DB_PASSWORD'); },
  get DB_NAME() { return get('DB_NAME', 'encuesta_escolar'); },
  get SITE_URL() { return get('SITE_URL', 'http://localhost:4321').replace(/\/+$/, ''); },
  get GOOGLE_CLIENT_ID() { return get('GOOGLE_CLIENT_ID'); },
  get GOOGLE_CLIENT_SECRET() { return get('GOOGLE_CLIENT_SECRET'); },
  get ADMIN_EMAILS() { return list('ADMIN_EMAILS'); },
  get PSICOLOGIA_EMAILS() { return list('PSICOLOGIA_EMAILS').filter((e) => !list('ADMIN_EMAILS').includes(e)); },
  get ALLOWED_DOMAIN() { return get('ALLOWED_DOMAIN').toLowerCase().replace(/^@/, ''); },
  get SCHOOL_NAME() { return get('SCHOOL_NAME', 'Nuestro Colegio'); },
  /** Ruta del .env que se está usando (para diagnóstico) */
  get ENV_FILE() { return ENV_PATH; },
  get ENV_FOUND() { fileVars(); return cacheMtime !== -1 && fs.existsSync(ENV_PATH); },
};

export const isHttps = () => env.SITE_URL.startsWith('https://');
