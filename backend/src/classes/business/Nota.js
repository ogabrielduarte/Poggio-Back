import sanitizeHtml from 'sanitize-html';
import ErroNegocio from './ErroNegocio.js';
import NotaPersistence from '../persistence/NotaPersistence.js';
import EtiquetaPersistence from '../persistence/EtiquetaPersistence.js';
import { transacao } from '../../config/db.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Só o HTML que o editor do Poggio gera: negrito, itálico, tamanhos e afazeres.
const HTML_PERMITIDO = {
  allowedTags: ['b', 'strong', 'i', 'em', 'u', 'br', 'p', 'div', 'span', 'font', 'ul', 'ol', 'li'],
  allowedAttributes: { font: ['size'], div: ['class'], span: ['class', 'contenteditable'] },
  allowedClasses: { div: ['todo', 'done'], span: ['box'] }
};

export default class Nota {
  constructor(d) {
    Object.assign(this, d);
  }

  /** Valida e normaliza os dados vindos do cliente. */
  static normalizar(d, agora = Date.now()) {
    if (!UUID.test(String(d.id ?? ''))) throw new ErroNegocio('Id da nota inválido.');
    const titulo = String(d.titulo ?? d.title ?? '').trim();
    const corpo = sanitizeHtml(String(d.corpo ?? d.body ?? ''), HTML_PERMITIDO);
    if (titulo.length > 200) throw new ErroNegocio('O título deve ter até 200 caracteres.');
    if (corpo.length > 200_000) throw new ErroNegocio('A anotação é grande demais.', 413);
    const atualizada = Math.min(Number(d.atualizada ?? d.updated) || agora, agora + 60_000);
    const criada = Number(d.criada ?? d.created) || atualizada;
    const etiquetaId = d.etiquetaId || null;
    if (etiquetaId && !UUID.test(etiquetaId)) throw new ErroNegocio('Etiqueta inválida.');
    return { id: d.id, titulo, corpo, atualizada, criada, etiquetaId };
  }

  static async #salvar(usuarioId, dados, db) {
    const n = Nota.normalizar(dados);
    if (n.etiquetaId && !(await EtiquetaPersistence.buscar(n.etiquetaId, usuarioId, db))) {
      n.etiquetaId = null; // etiqueta apagada ou de outro usuário: salva a nota sem etiqueta
    }
    return NotaPersistence.salvar({ ...n, usuarioId }, db);
  }

  static async criar(usuarioId, dados) {
    const salva = await Nota.#salvar(usuarioId, dados, undefined);
    if (!salva) throw new ErroNegocio('Já existe uma nota com esse id.', 409);
    return new Nota(salva);
  }

  static async atualizar(id, usuarioId, dados) {
    if (!(await NotaPersistence.buscar(id, usuarioId))) throw new ErroNegocio('Anotação não encontrada.', 404);
    const salva = await Nota.#salvar(usuarioId, { ...dados, id, atualizada: Date.now() }, undefined);
    return new Nota(salva);
  }

  static async buscar(id, usuarioId) {
    const d = await NotaPersistence.buscar(id, usuarioId);
    if (!d) throw new ErroNegocio('Anotação não encontrada.', 404);
    return new Nota(d);
  }

  static async listar(usuarioId, { desde, etiquetaId } = {}) {
    if (etiquetaId && !UUID.test(etiquetaId)) throw new ErroNegocio('Etiqueta inválida.');
    const rows = await NotaPersistence.listar(usuarioId, { desde: Number(desde) || 0, etiquetaId: etiquetaId || null });
    return rows.map(r => new Nota(r));
  }

  static async excluir(id, usuarioId) {
    if (!(await NotaPersistence.excluir(id, usuarioId, Date.now()))) throw new ErroNegocio('Anotação não encontrada.', 404);
  }

  /**
   * Recebe a fila do modo offline: [{op:'upsert'|'delete', id, note|nota, ts}].
   * Tudo ou nada (transação). Retorna o instante do servidor e as mudanças que o aparelho ainda não tem.
   */
  static async sincronizar(usuarioId, ops, desde = 0) {
    if (!Array.isArray(ops) || ops.length > 500) throw new ErroNegocio('Fila de sincronização inválida.');
    const ordenadas = [...ops].sort((a, b) => (a.ts || 0) - (b.ts || 0));
    await transacao(async db => {
      for (const o of ordenadas) {
        if (o.op === 'upsert') {
          const d = o.note ?? o.nota ?? {};
          await Nota.#salvar(usuarioId, { ...d, id: d.id ?? o.id }, db);
        } else if (o.op === 'delete') {
          if (!UUID.test(String(o.id))) throw new ErroNegocio('Id da nota inválido.');
          await NotaPersistence.excluir(o.id, usuarioId, Math.min(Number(o.ts) || Date.now(), Date.now() + 60_000), db);
        } else throw new ErroNegocio('Operação desconhecida.');
      }
    });
    return { servidor: Date.now(), mudancas: await Nota.listar(usuarioId, { desde: desde || 1 }) };
  }

  /** Formato esperado pelo front (title/body/updated/created) mais os campos novos. */
  toJSON() {
    return {
      id: this.id, title: this.titulo, body: this.corpo,
      created: Number(this.criada), updated: Number(this.atualizada),
      etiquetaId: this.etiquetaId, deleted: !!this.excluida
    };
  }
}
