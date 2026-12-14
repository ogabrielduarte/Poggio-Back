const crypto = require('crypto');
const ErroNegocio = require('./ErroNegocio');

const MAX_TITULO = 200;
const MAX_CONTEUDO = 200000; // caracteres

function paraISO(valor, padrao) {
  if (valor === undefined || valor === null || valor === '') return padrao;
  const d = new Date(valor);
  if (Number.isNaN(d.getTime())) throw new ErroNegocio('Data inválida.');
  return d.toISOString();
}

class Nota {
  constructor({
    id = null,
    usuarioId = null,
    titulo = '',
    conteudo = '',
    criadaEm = null,
    atualizadaEm = null,
    excluida = false,
  } = {}) {
    const agora = new Date().toISOString();
    this.id = id || crypto.randomUUID(); // o cliente pode gerar o id (uso offline)
    this.usuarioId = usuarioId;
    this.titulo = String(titulo ?? '').trim();
    // conteudo: texto rico serializado pelo front (HTML ou JSON em string)
    this.conteudo = typeof conteudo === 'string' ? conteudo : JSON.stringify(conteudo ?? '');
    this.criadaEm = paraISO(criadaEm, agora);
    this.atualizadaEm = paraISO(atualizadaEm, agora);
    this.excluida = Boolean(excluida);
  }

  validar() {
    if (this.titulo.length > MAX_TITULO) {
      throw new ErroNegocio(`O título deve ter no máximo ${MAX_TITULO} caracteres.`);
    }
    if (this.conteudo.length > MAX_CONTEUDO) {
      throw new ErroNegocio('O conteúdo da nota é grande demais.');
    }
    if (!this.excluida && this.titulo === '' && this.conteudo.trim() === '') {
      throw new ErroNegocio('A nota está vazia.');
    }
    if (!/^[\w-]{8,64}$/.test(this.id)) {
      throw new ErroNegocio('Identificador de nota inválido.');
    }
    return this;
  }

  static deLinha(linha) {
    if (!linha) return null;
    return new Nota({
      id: linha.id,
      usuarioId: linha.usuario_id,
      titulo: linha.titulo,
      conteudo: linha.conteudo,
      criadaEm: linha.criada_em,
      atualizadaEm: linha.atualizada_em,
      excluida: linha.excluida === 1,
    });
  }

  toJSON() {
    return {
      id: this.id,
      titulo: this.titulo,
      conteudo: this.conteudo,
      criadaEm: this.criadaEm,
      atualizadaEm: this.atualizadaEm,
      excluida: this.excluida,
    };
  }
}

module.exports = Nota;
