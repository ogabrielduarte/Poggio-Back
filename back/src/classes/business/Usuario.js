const bcrypt = require('bcryptjs');
const ErroNegocio = require('./ErroNegocio');

const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

class Usuario {
  constructor({ id = null, nome, email, senhaHash = null, criadoEm = null }) {
    this.id = id;
    this.nome = nome;
    this.email = email;
    this.senhaHash = senhaHash;
    this.criadoEm = criadoEm;
  }

  static normalizarEmail(email) {
    return String(email || '').trim().toLowerCase();
  }

  static validarCadastro({ nome, email, senha }) {
    if (!nome || String(nome).trim().length < 2) {
      throw new ErroNegocio('Informe um nome com ao menos 2 caracteres.');
    }
    if (!REGEX_EMAIL.test(Usuario.normalizarEmail(email))) {
      throw new ErroNegocio('E-mail inválido.');
    }
    if (typeof senha !== 'string' || senha.length < 6) {
      throw new ErroNegocio('A senha deve ter ao menos 6 caracteres.');
    }
  }

  // Cria um usuário novo já validado e com a senha criptografada.
  static async criar({ nome, email, senha }) {
    Usuario.validarCadastro({ nome, email, senha });
    const senhaHash = await bcrypt.hash(senha, 10);
    return new Usuario({
      nome: String(nome).trim(),
      email: Usuario.normalizarEmail(email),
      senhaHash,
    });
  }

  verificarSenha(senha) {
    return bcrypt.compare(String(senha || ''), this.senhaHash);
  }

  static deLinha(linha) {
    if (!linha) return null;
    return new Usuario({
      id: linha.id,
      nome: linha.nome,
      email: linha.email,
      senhaHash: linha.senha_hash,
      criadoEm: linha.criado_em,
    });
  }

  // Nunca expõe o hash da senha.
  toJSON() {
    return { id: this.id, nome: this.nome, email: this.email, criadoEm: this.criadoEm };
  }
}

module.exports = Usuario;
