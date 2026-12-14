const path = require('path');

const config = {
  porta: Number(process.env.PORT) || 3000,
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-NAO-USE-EM-PRODUCAO',
  jwtExpiraEm: process.env.JWT_EXPIRA_EM || '30d',
  dbPath: process.env.DB_PATH || path.join(__dirname, '..', 'data', 'poggio.db'),
  frontDir: path.join(__dirname, '..', '..', 'front'),
};

if (!process.env.JWT_SECRET) {
  console.warn('[aviso] JWT_SECRET não definido: usando chave de desenvolvimento.');
}

module.exports = config;
