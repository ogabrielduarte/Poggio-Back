const Nota = require('../classes/business/Nota');
const ErroNegocio = require('../classes/business/ErroNegocio');
const NotaDAO = require('../classes/persistence/NotaDAO');

const notaDAO = new NotaDAO();
const MAX_LOTE = 500;

// GET /api/notas            -> notas ativas
// GET /api/notas?desde=ISO  -> alterações (inclusive exclusões) desde a data
function listar(req, res, next) {
  try {
    const { desde } = req.query;
    if (desde) {
      const d = new Date(desde);
      if (Number.isNaN(d.getTime())) throw new ErroNegocio('Parâmetro "desde" inválido.');
      const notas = notaDAO.listarDesde(req.usuarioId, d.toISOString());
      return res.json({ notas, sincronizadoEm: new Date().toISOString() });
    }
    res.json({ notas: notaDAO.listar(req.usuarioId), sincronizadoEm: new Date().toISOString() });
  } catch (e) {
    next(e);
  }
}

// GET /api/notas/:id
function buscar(req, res, next) {
  try {
    const nota = notaDAO.buscarPorId(req.params.id, req.usuarioId);
    if (!nota || nota.excluida) throw new ErroNegocio('Nota não encontrada.', 404);
    res.json({ nota });
  } catch (e) {
    next(e);
  }
}

// POST /api/notas  { id?, titulo, conteudo }
function criar(req, res, next) {
  try {
    const nota = new Nota({ ...req.body, usuarioId: req.usuarioId, excluida: false }).validar();
    if (notaDAO.buscarPorId(nota.id, req.usuarioId)) {
      throw new ErroNegocio('Já existe uma nota com este id.', 409);
    }
    res.status(201).json({ nota: notaDAO.inserir(nota) });
  } catch (e) {
    if (e.code === 'SQLITE_CONSTRAINT_PRIMARYKEY') {
      return next(new ErroNegocio('Já existe uma nota com este id.', 409));
    }
    next(e);
  }
}

// PUT /api/notas/:id  { titulo, conteudo }
function atualizar(req, res, next) {
  try {
    const existente = notaDAO.buscarPorId(req.params.id, req.usuarioId);
    if (!existente || existente.excluida) throw new ErroNegocio('Nota não encontrada.', 404);

    const nota = new Nota({
      ...existente.toJSON(),
      titulo: req.body?.titulo ?? existente.titulo,
      conteudo: req.body?.conteudo ?? existente.conteudo,
      usuarioId: req.usuarioId,
      atualizadaEm: new Date().toISOString(),
    }).validar();

    res.json({ nota: notaDAO.atualizar(nota) });
  } catch (e) {
    next(e);
  }
}

// DELETE /api/notas/:id
function excluir(req, res, next) {
  try {
    if (!notaDAO.excluir(req.params.id, req.usuarioId)) {
      throw new ErroNegocio('Nota não encontrada.', 404);
    }
    res.status(204).end();
  } catch (e) {
    next(e);
  }
}

// POST /api/notas/sincronizar
// { notas: [{ id, titulo, conteudo, criadaEm, atualizadaEm, excluida }], ultimaSincronizacao?: ISO }
// Recebe a fila offline do cliente, aplica (última escrita vence) e devolve
// tudo o que mudou no servidor desde a última sincronização.
function sincronizar(req, res, next) {
  try {
    const { notas = [], ultimaSincronizacao = null } = req.body || {};
    if (!Array.isArray(notas)) throw new ErroNegocio('"notas" deve ser uma lista.');
    if (notas.length > MAX_LOTE) throw new ErroNegocio(`Máximo de ${MAX_LOTE} notas por lote.`);

    const recebidas = notas.map((n) =>
      new Nota({ ...n, usuarioId: req.usuarioId }).validar()
    );

    const inicioSync = new Date().toISOString();
    const resultado = notaDAO.sincronizar(recebidas);

    let desde = '1970-01-01T00:00:00.000Z';
    if (ultimaSincronizacao) {
      const d = new Date(ultimaSincronizacao);
      if (Number.isNaN(d.getTime())) throw new ErroNegocio('"ultimaSincronizacao" inválida.');
      desde = d.toISOString();
    }

    res.json({
      aplicadas: resultado.aplicadas,
      ignoradas: resultado.ignoradas, // o servidor já tinha uma versão mais recente
      notas: notaDAO.listarDesde(req.usuarioId, desde),
      sincronizadoEm: inicioSync,
    });
  } catch (e) {
    next(e);
  }
}

module.exports = { listar, buscar, criar, atualizar, excluir, sincronizar };
