
const { Pool } = require('pg');

class Banco {
  static pool = null;

  static conectar() {
    if (!Banco.pool) {
      Banco.pool = new Pool({
        host: process.env.DB_HOST,
        port: process.env.DB_PORT || 5432,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
      });
    }

    return Banco.pool;
  }
}

module.exports = Banco;
