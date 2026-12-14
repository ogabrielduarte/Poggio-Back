const express = require('express');
const cors = require('cors');
const fs = require('fs');
const config = require('./config');
const rotas = require('./routes');
const { naoEncontrado, tratarErros } = require('./middleware/erros');

const app = express();

app.use(cors());
app.use(express.json({ limit: '2mb' }));

app.use('/api', rotas);
app.use('/api', naoEncontrado);

// Serve o front (PWA) na mesma origem, se a pasta existir.
if (fs.existsSync(config.frontDir)) {
  app.use(express.static(config.frontDir, {
    setHeaders: (res, caminho) => {
      // O service worker precisa ser sempre revalidado.
      if (caminho.endsWith('sw.js')) res.setHeader('Cache-Control', 'no-cache');
    },
  }));
}

app.use(tratarErros);

module.exports = app;
