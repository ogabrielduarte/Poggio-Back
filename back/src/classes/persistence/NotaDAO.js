
const Banco = require('./Banco');
const Nota = require('../business/Nota');

class NotaDAO {
  constructor() {
    this.db = Banco.conectar();
  }

  #params(n) {
    return [
      n.id,
      n.usuarioId,
      n.titulo,
      n.conteudo,
      n.criadaEm,
      n.atualizadaEm,
      n.excluida ? 1 : 0,
    ];
  }

  // CREATE
  async inserir(nota) {
    await this.db.query(`
      INSERT INTO notas (
        id, usuario_id, titulo, conteudo,
        criada_em, atualizada_em, excluida
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
    `, this.#params(nota));

    return this.buscarPorId(nota.id, nota.usuarioId);
  }

  // READ
  async buscarPorId(id, usuarioId) {
    const resultado = await this.db.query(
      'SELECT * FROM notas WHERE id = $1 AND usuario_id = $2',
      [id, usuarioId]
    );

    return Nota.deLinha(resultado.rows[0]);
  }

  async listar(usuarioId) {
    const resultado = await this.db.query(`
      SELECT * FROM notas
      WHERE usuario_id = $1 AND excluida = 0
      ORDER BY atualizada_em DESC
    `, [usuarioId]);

    return resultado.rows.map(Nota.deLinha);
  }

  // Inclui notas excluídas.
  async listarDesde(usuarioId, desdeISO) {
    const resultado = await this.db.query(`
      SELECT * FROM notas
      WHERE usuario_id = $1 AND atualizada_em > $2
      ORDER BY atualizada_em ASC
    `, [usuarioId, desdeISO]);

    return resultado.rows.map(Nota.deLinha);
  }

  // UPDATE
  async atualizar(nota) {
    const resultado = await this.db.query(`
      UPDATE notas
      SET titulo = $1,
          conteudo = $2,
          atualizada_em = $3
      WHERE id = $4
        AND usuario_id = $5
        AND excluida = 0
    `, [
      nota.titulo,
      nota.conteudo,
      nota.atualizadaEm,
      nota.id,
      nota.usuarioId,
    ]);

    return resultado.rowCount > 0
      ? this.buscarPorId(nota.id, nota.usuarioId)
      : null;
  }

  // DELETE (exclusão lógica)
  async excluir(id, usuarioId) {
    const resultado = await this.db.query(`
      UPDATE notas
      SET excluida = 1,
          atualizada_em = $1
      WHERE id = $2
        AND usuario_id = $3
        AND excluida = 0
    `, [
      new Date().toISOString(),
      id,
      usuarioId,
    ]);

    return resultado.rowCount > 0;
  }

  // Sincronização em lote
  async sincronizar(notas) {
    const client = await this.db.connect();

    const resultado = {
      aplicadas: [],
      ignoradas: [],
    };

    try {
      await client.query('BEGIN');

      for (const n of notas) {
        const info = await client.query(`
          INSERT INTO notas (
            id, usuario_id, titulo, conteudo,
            criada_em, atualizada_em, excluida
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7)

          ON CONFLICT (id) DO UPDATE SET
            titulo = EXCLUDED.titulo,
            conteudo = EXCLUDED.conteudo,
            atualizada_em = EXCLUDED.atualizada_em,
            excluida = EXCLUDED.excluida

          WHERE notas.usuario_id = EXCLUDED.usuario_id
            AND EXCLUDED.atualizada_em > notas.atualizada_em
        `, this.#params(n));

        (info.rowCount > 0
          ? resultado.aplicadas
          : resultado.ignoradas
        ).push(n.id);
      }

      await client.query('COMMIT');

      return resultado;

    } catch (erro) {
      await client.query('ROLLBACK');
      throw erro;

    } finally {
      client.release();
    }
  }

  // Manutenção
  async limparExcluidasAntesDe(isoData) {
    const resultado = await this.db.query(`
      DELETE FROM notas
      WHERE excluida = 1
        AND atualizada_em < $1
    `, [isoData]);

    return resultado.rowCount;
  }
}

module.exports = NotaDAO;
