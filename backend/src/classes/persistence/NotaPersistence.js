import { pool } from '../../config/db.js';

// Datas saem como milissegundos (mesmo formato usado no front: Date.now()).
const COLS = `id, etiqueta_id AS "etiquetaId", titulo, corpo,
  (extract(epoch FROM criada_em) * 1000)::bigint     AS criada,
  (extract(epoch FROM atualizada_em) * 1000)::bigint AS atualizada,
  (excluida_em IS NOT NULL)                          AS excluida`;

export default class NotaPersistence {
  /**
   * Cria ou atualiza (UPSERT). Só grava se a versão recebida for mais nova
   * que a do banco (last-write-wins) e se a nota pertencer ao mesmo usuário.
   * Retorna null quando a gravação foi ignorada.
   */
  static async salvar({ id, usuarioId, etiquetaId, titulo, corpo, criada, atualizada }, db = pool) {
    const { rows } = await db.query(
      `INSERT INTO notas (id, usuario_id, etiqueta_id, titulo, corpo, criada_em, atualizada_em)
       VALUES ($1, $2, $3, $4, $5, to_timestamp($6 / 1000.0), to_timestamp($7 / 1000.0))
       ON CONFLICT (id) DO UPDATE
          SET etiqueta_id = EXCLUDED.etiqueta_id, titulo = EXCLUDED.titulo, corpo = EXCLUDED.corpo,
              atualizada_em = EXCLUDED.atualizada_em, excluida_em = NULL
        WHERE notas.usuario_id = EXCLUDED.usuario_id
          AND notas.atualizada_em < EXCLUDED.atualizada_em
       RETURNING ${COLS}`,
      [id, usuarioId, etiquetaId, titulo, corpo, criada, atualizada]);
    return rows[0] ?? null;
  }

  /** Sem `desde`: só notas ativas. Com `desde`: tudo que mudou depois, inclusive exclusões. */
  static async listar(usuarioId, { desde = 0, etiquetaId = null } = {}, db = pool) {
    const { rows } = await db.query(
      `SELECT ${COLS} FROM notas
        WHERE usuario_id = $1
          AND ($2::bigint > 0 OR excluida_em IS NULL)
          AND atualizada_em > to_timestamp($2 / 1000.0)
          AND ($3::uuid IS NULL OR etiqueta_id = $3)
        ORDER BY atualizada_em DESC`,
      [usuarioId, desde, etiquetaId]);
    return rows;
  }

  static async buscar(id, usuarioId, db = pool) {
    const { rows } = await db.query(
      `SELECT ${COLS} FROM notas WHERE id = $1 AND usuario_id = $2 AND excluida_em IS NULL`,
      [id, usuarioId]);
    return rows[0] ?? null;
  }

  /** Exclusão lógica (lápide), para que os outros dispositivos fiquem sabendo. */
  static async excluir(id, usuarioId, quando, db = pool) {
    const { rowCount } = await db.query(
      `UPDATE notas
          SET excluida_em = to_timestamp($3 / 1000.0), atualizada_em = to_timestamp($3 / 1000.0)
        WHERE id = $1 AND usuario_id = $2 AND atualizada_em <= to_timestamp($3 / 1000.0)`,
      [id, usuarioId, quando]);
    return rowCount > 0;
  }
}
