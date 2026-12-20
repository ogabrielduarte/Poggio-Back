import { pool } from '../../config/db.js';

const COLS = `id, usuario_id AS "usuarioId", nome, cor`;

export default class EtiquetaPersistence {
  static async inserir({ usuarioId, nome, cor }, db = pool) {
    const { rows } = await db.query(
      `INSERT INTO etiquetas (usuario_id, nome, cor) VALUES ($1, $2, $3) RETURNING ${COLS}`,
      [usuarioId, nome, cor]);
    return rows[0];
  }

  static async listar(usuarioId, db = pool) {
    const { rows } = await db.query(
      `SELECT ${COLS} FROM etiquetas WHERE usuario_id = $1 ORDER BY nome`, [usuarioId]);
    return rows;
  }

  static async buscar(id, usuarioId, db = pool) {
    const { rows } = await db.query(
      `SELECT ${COLS} FROM etiquetas WHERE id = $1 AND usuario_id = $2`, [id, usuarioId]);
    return rows[0] ?? null;
  }

  static async atualizar(id, usuarioId, { nome, cor }, db = pool) {
    const { rows } = await db.query(
      `UPDATE etiquetas SET nome = $3, cor = $4
        WHERE id = $1 AND usuario_id = $2 RETURNING ${COLS}`,
      [id, usuarioId, nome, cor]);
    return rows[0] ?? null;
  }

  static async excluir(id, usuarioId, db = pool) {
    const { rowCount } = await db.query(
      `DELETE FROM etiquetas WHERE id = $1 AND usuario_id = $2`, [id, usuarioId]);
    return rowCount > 0;
  }
}
