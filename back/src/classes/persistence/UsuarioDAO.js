
const Banco = require('./Banco');
const Usuario = require('../business/Usuario');
const ErroNegocio = require('../business/ErroNegocio');

class UsuarioDAO {
  constructor() {
    this.db = Banco.conectar();
  }

  // CREATE
  async inserir(usuario) {
    try {
      const resultado = await this.db.query(`
        INSERT INTO usuarios (nome, email, senha_hash)
        VALUES ($1, $2, $3)
        RETURNING id
      `, [
        usuario.nome,
        usuario.email,
        usuario.senhaHash,
      ]);

      return this.buscarPorId(resultado.rows[0].id);

    } catch (e) {
      if (e.code === '23505') {
        throw new ErroNegocio('Este e-mail já está cadastrado.', 409);
      }

      throw e;
    }
  }

  // READ
  async buscarPorId(id) {
    const resultado = await this.db.query(
      'SELECT * FROM usuarios WHERE id = $1',
      [id]
    );

    return Usuario.deLinha(resultado.rows[0]);
  }

  async buscarPorEmail(email) {
    const resultado = await this.db.query(
      'SELECT * FROM usuarios WHERE email = $1',
      [Usuario.normalizarEmail(email)]
    );

    return Usuario.deLinha(resultado.rows[0]);
  }

  // UPDATE
  async atualizar(usuario) {
    await this.db.query(`
      UPDATE usuarios
      SET nome = $1,
          email = $2,
          senha_hash = $3
      WHERE id = $4
    `, [
      usuario.nome,
      usuario.email,
      usuario.senhaHash,
      usuario.id,
    ]);

    return this.buscarPorId(usuario.id);
  }

  // DELETE
  async excluir(id) {
    const resultado = await this.db.query(
      'DELETE FROM usuarios WHERE id = $1',
      [id]
    );

    return resultado.rowCount > 0;
  }
}

module.exports = UsuarioDAO;
