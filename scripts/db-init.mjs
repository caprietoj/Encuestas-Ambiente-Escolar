// Crea la base de datos y las tablas usando sql/schema.sql y los datos de .env
import fs from 'node:fs';
import path from 'node:path';
import mysql from 'mysql2/promise';

try { process.loadEnvFile(path.resolve('.env')); } catch { console.warn('Aviso: no se encontró .env, se usan valores por defecto.'); }

const dbName = process.env.DB_NAME || 'encuesta_escolar';
if (!/^[A-Za-z0-9_]+$/.test(dbName)) throw new Error('DB_NAME solo puede tener letras, números y _');

let sql = fs.readFileSync(path.resolve('sql/schema.sql'), 'utf8').replaceAll('encuesta_escolar', dbName);

const conn = await mysql.createConnection({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  multipleStatements: true,
});
await conn.query(sql);

const admins = (process.env.ADMIN_EMAILS || '').split(/[,;\s]+/).map((e) => e.trim().toLowerCase()).filter(Boolean);
for (const email of admins) {
  await conn.query(`INSERT INTO \`${dbName}\`.users (email, role) VALUES (?, 'admin') ON DUPLICATE KEY UPDATE role='admin', active=1`, [email]);
}
const psico = (process.env.PSICOLOGIA_EMAILS || '').split(/[,;\s]+/).map((e) => e.trim().toLowerCase()).filter((e) => e && !admins.includes(e));
for (const email of psico) {
  await conn.query(`INSERT INTO \`${dbName}\`.users (email, role) VALUES (?, 'psicologia') ON DUPLICATE KEY UPDATE role='psicologia', active=1`, [email]);
}
await conn.end();
console.log(`✔ Base de datos "${dbName}" lista.`);
if (admins.length) console.log('  Administradores: ' + admins.join(', '));
if (psico.length) console.log('  Psicología: ' + psico.join(', '));
