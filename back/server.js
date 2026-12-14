const config = require('./src/config');
const Banco = require('./src/classes/persistence/Banco');
const app = require('./src/app');

Banco.conectar();

const servidor = app.listen(config.porta, () => {
  console.log(`Poggio rodando em http://localhost:${config.porta}`);
});

function encerrar() {
  servidor.close(() => {
    Banco.fechar();
    process.exit(0);
  });
}
process.on('SIGINT', encerrar);
process.on('SIGTERM', encerrar);
