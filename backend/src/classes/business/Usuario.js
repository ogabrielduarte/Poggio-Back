import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import ErroNegocio from './ErroNegocio.js';
import UsuarioPersistence from '../persistence/UsuarioPersistence.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default class Usuario {
  constructor({ id, nome, email, senhaHash }) {
    Object.assign(this, { id, nome, email, senhaHash });
  }

  static async cadastrar({ nome, email, senha }) {
    if (nome == null) throw new ErroNegocio('Informe o nome.');
    nome = String(nome).trim();
    if (!nome) throw new ErroNegocio('Informe o nome.');
    if (nome.length > 80) throw new ErroNegocio('O nome deve ter no máximo 80 caracteres.');
    email = String(email ?? '').trim().toLowerCase();
    senha = String(senha ?? '');
    if (!EMAIL.test(email)) throw new ErroNegocio('E-mail inválido.');
    if (senha.length < 6) throw new ErroNegocio('A senha deve ter ao menos 6 caracteres.');
    if (await UsuarioPersistence.buscarPorEmail(email)) throw new ErroNegocio('Este e-mail já está cadastrado.', 409);

    const senhaHash = await bcrypt.hash(senha, 10);
    return new Usuario(await UsuarioPersistence.inserir({ nome, email, senhaHash }));
  }

  static async autenticar({ email, senha }) {
    const dados = await UsuarioPersistence.buscarPorEmail(String(email ?? '').trim());
    const ok = dados && await bcrypt.compare(String(senha ?? ''), dados.senhaHash);
    if (!ok) throw new ErroNegocio('E-mail ou senha incorretos.', 401);
    return new Usuario(dados);
  }

  static async buscar(id) {
    const dados = await UsuarioPersistence.buscarPorId(id);
    if (!dados) throw new ErroNegocio('Usuário não encontrado.', 404);
    return new Usuario(dados);
  }

  async atualizar({ nome, senha }) {
    const novoNome = nome === undefined || nome === null ? null : String(nome).trim();
    if (novoNome !== null && !novoNome) throw new ErroNegocio('Informe o nome.');
    if (novoNome !== null && novoNome.length > 80) throw new ErroNegocio('O nome deve ter no máximo 80 caracteres.');
    if (senha !== undefined && String(senha).length < 6) throw new ErroNegocio('A senha deve ter ao menos 6 caracteres.');
    const senhaHash = senha === undefined ? null : await bcrypt.hash(String(senha), 10);
    Object.assign(this, await UsuarioPersistence.atualizar(this.id, { nome: novoNome, senhaHash }));
    return this;
  }

  async excluir() {
    await UsuarioPersistence.excluir(this.id);
  }

  gerarToken() {
    return jwt.sign({ sub: this.id }, process.env.JWT_SECRET, { expiresIn: '30d' });
  }

  static verificarToken(token) {
    try { return jwt.verify(token, process.env.JWT_SECRET).sub; }
    catch { throw new ErroNegocio('Sessão expirada. Entre novamente.', 401); }
  }

  /** Formato esperado pelo front: {name, email, token}. */
  paraResposta() {
    return { name: this.nome, email: this.email, token: this.gerarToken() };
  }
}
