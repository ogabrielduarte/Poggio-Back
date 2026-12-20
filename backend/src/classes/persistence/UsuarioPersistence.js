import { pool } from '../../config/db.js';

/** Persistência: apenas SQL. Nenhuma regra de negócio aqui. */
export default class UsuarioPersistence {
  static async inserir({ nome, email, senhaHash }, db = pool) {
    const { rows } = await db.query(
      `INSERT INTO usuarios (nome, email, senha_hash)
       VALUES ($1, $2, $3)
       RETURNING id, nome, email, senha_hash AS "senhaHash"`,
      [nome, email, senhaHash]);
    return rows[0];
  }

  static async buscarPorEmail(email, db = pool) {
    const { rows } = await db.query(
      `SELECT id, nome, email, senha_hash AS "senhaHash"
         FROM usuarios WHERE lower(email) = lower($1)`, [email]);
    return rows[0] ?? null;
  }

  static async buscarPorId(id, db = pool) {
    const { rows } = await db.query(
      `SELECT id, nome, email, senha_hash AS "senhaHash" FROM usuarios WHERE id = $1`, [id]);
    return rows[0] ?? null;
  }

  static async atualizar(id, { nome, senhaHash }, db = pool) {
    const { rows } = await db.query(
      `UPDATE usuarios
          SET nome = COALESCE($2, nome), senha_hash = COALESCE($3, senha_hash)
        WHERE id = $1
    RETURNING id, nome, email, senha_hash AS "senhaHash"`,
      [id, nome ?? null, senhaHash ?? null]);
    return rows[0] ?? null;
  }

  static async excluir(id, db = pool) {
    const { rowCount } = await db.query(`DELETE FROM usuarios WHERE id = $1`, [id]);
    return rowCount > 0;
  }
}
