import 'dotenv/config';
import express from 'express';
import routes from './routes/index.js';
import { tratarErros } from './middleware/http.js';

for (const v of ['DATABASE_URL', 'JWT_SECRET']) {
  if (!process.env[v]) { console.error(`Defina ${v} no arquivo .env (veja .env.example).`); process.exit(1); }
}

// Domínios do front autorizados a chamar a API.
const ORIGENS_PERMITIDAS = ['https://poggio-weld.vercel.app'];

const app = express();
app.disable('x-powered-by');

// CORS: o front e a API ficam em domínios diferentes. A sessão vai no cabeçalho Authorization (sem cookies).
app.use('/api', (req, res, next) => {
  const origem = req.headers.origin;
  if (ORIGENS_PERMITIDAS.includes(origem)) {
    res.setHeader('Access-Control-Allow-Origin', origem);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Max-Age', '86400');
  }
  if (req.method === 'OPTIONS') return res.sendStatus(204); // pré-requisição (preflight) do navegador
  next();
});

app.use(express.json({ limit: '2mb' })); // a fila offline pode carregar várias notas de uma vez

app.use('/api', routes);
app.use('/api', (_req, res) => res.status(404).json({ message: 'Rota não encontrada.' }));

app.use(tratarErros);

const porta = process.env.PORT ?? 3000;
app.listen(porta, () => console.log(`Poggio rodando em http://localhost:${porta}`));
