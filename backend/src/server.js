import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import routes from './routes/index.js';
import { tratarErros } from './middleware/http.js';

for (const v of ['DATABASE_URL', 'JWT_SECRET']) {
  if (!process.env[v]) { console.error(`Defina ${v} no arquivo .env (veja .env.example).`); process.exit(1); }
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '2mb' })); // a fila offline pode carregar várias notas de uma vez

app.use('/api', routes);
app.use('/api', (_req, res) => res.status(404).json({ message: 'Rota não encontrada.' }));

// O front (PWA) é servido pela mesma origem, então fetch('/api/...') funciona sem CORS.
const raiz = path.dirname(fileURLToPath(import.meta.url));
app.use(express.static(path.resolve(raiz, '..', process.env.FRONT_DIR ?? '../poggio')));

app.use(tratarErros);

const porta = process.env.PORT ?? 3000;
app.listen(porta, () => console.log(`Poggio rodando em http://localhost:${porta}`));
