import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from '../src/config/db.js';

if (!process.env.DATABASE_URL) {
  console.error('Defina DATABASE_URL no arquivo .env.');
  process.exit(1);
}
const raiz = path.dirname(fileURLToPath(import.meta.url));
const sql = fs.readFileSync(path.join(raiz, '..', 'sql', 'schema.sql'), 'utf8');

try {
  await pool.query(sql);
  console.log('Tabelas criadas (ou já existiam): usuarios, etiquetas, notas.');
} catch (e) {
  console.error('Erro ao criar as tabelas:', e.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}