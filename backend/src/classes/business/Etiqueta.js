import ErroNegocio from './ErroNegocio.js';
import EtiquetaPersistence from '../persistence/EtiquetaPersistence.js';

const COR_PADRAO = '#8d8e94';

export default class Etiqueta {
  constructor({ id, usuarioId, nome, cor }) {
    Object.assign(this, { id, usuarioId, nome, cor });
  }

  static validar({ nome, cor }) {
    nome = String(nome ?? '').trim();
    cor = String(cor ?? COR_PADRAO);
    if (!nome || nome.length > 40) throw new ErroNegocio('O nome da etiqueta deve ter de 1 a 40 caracteres.');
    if (!/^#[0-9a-fA-F]{6}$/.test(cor)) throw new ErroNegocio('Cor inválida. Use o formato #RRGGBB.');
    return { nome, cor };
  }

  static async #executar(fn) {
    try { return await fn(); }
    catch (e) {
      if (e.code === '23505') throw new ErroNegocio('Você já tem uma etiqueta com esse nome.', 409);
      throw e;
    }
  }

  static async criar(usuarioId, dados) {
    const v = Etiqueta.validar(dados);
    return new Etiqueta(await Etiqueta.#executar(() => EtiquetaPersistence.inserir({ usuarioId, ...v })));
  }

  static async listar(usuarioId) {
    return (await EtiquetaPersistence.listar(usuarioId)).map(d => new Etiqueta(d));
  }

  static async buscar(id, usuarioId) {
    const d = await EtiquetaPersistence.buscar(id, usuarioId);
    if (!d) throw new ErroNegocio('Etiqueta não encontrada.', 404);
    return new Etiqueta(d);
  }

  static async atualizar(id, usuarioId, dados) {
    const atual = await Etiqueta.buscar(id, usuarioId);
    const v = Etiqueta.validar({ nome: dados.nome ?? atual.nome, cor: dados.cor ?? atual.cor });
    return new Etiqueta(await Etiqueta.#executar(() => EtiquetaPersistence.atualizar(id, usuarioId, v)));
  }

  /** As notas que usavam a etiqueta ficam sem etiqueta (ON DELETE SET NULL). */
  static async excluir(id, usuarioId) {
    if (!(await EtiquetaPersistence.excluir(id, usuarioId))) throw new ErroNegocio('Etiqueta não encontrada.', 404);
  }
}
