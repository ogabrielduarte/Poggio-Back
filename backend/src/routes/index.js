import { Router } from 'express';
import Usuario from '../classes/business/Usuario.js';
import Nota from '../classes/business/Nota.js';
import Etiqueta from '../classes/business/Etiqueta.js';
import { ah, autenticar } from '../middleware/http.js';

const r = Router();

/* ---------- Autenticação ---------- */
r.post('/auth/signup', ah(async (req, res) => {
  const u = await Usuario.cadastrar(req.body);
  res.status(201).json(u.paraResposta());
}));
r.post('/auth/login', ah(async (req, res) => {
  res.json((await Usuario.autenticar(req.body)).paraResposta());
}));
r.get('/me', autenticar, ah(async (req, res) => {
  const u = await Usuario.buscar(req.usuarioId);
  res.json({ name: u.nome, email: u.email });
}));
r.put('/me', autenticar, ah(async (req, res) => {
  const u = await (await Usuario.buscar(req.usuarioId)).atualizar(req.body);
  res.json({ name: u.nome, email: u.email });
}));
r.delete('/me', autenticar, ah(async (req, res) => {
  await (await Usuario.buscar(req.usuarioId)).excluir();
  res.status(204).end();
}));

/* ---------- Notas (CRUD + sincronização) ---------- */
r.use('/notes', autenticar);
// GET /api/notes            -> notas ativas
// GET /api/notes?since=ms   -> mudanças e exclusões depois de `since` (sincronização)
// GET /api/notes?etiquetaId=uuid -> filtra por etiqueta
r.get('/notes', ah(async (req, res) => {
  res.json({ servidor: Date.now(), notas: await Nota.listar(req.usuarioId, { desde: req.query.since, etiquetaId: req.query.etiquetaId }) });
}));
r.post('/notes', ah(async (req, res) => res.status(201).json(await Nota.criar(req.usuarioId, req.body))));
// Declarada antes de /notes/:id para "sync" não ser lido como id
r.post('/notes/sync', ah(async (req, res) => {
  res.json(await Nota.sincronizar(req.usuarioId, req.body.ops, Number(req.body.since) || 0));
}));
r.get('/notes/:id', ah(async (req, res) => res.json(await Nota.buscar(req.params.id, req.usuarioId))));
r.put('/notes/:id', ah(async (req, res) => res.json(await Nota.atualizar(req.params.id, req.usuarioId, req.body))));
r.delete('/notes/:id', ah(async (req, res) => { await Nota.excluir(req.params.id, req.usuarioId); res.status(204).end(); }));

/* ---------- Etiquetas (CRUD) ---------- */
r.use('/tags', autenticar);
r.get('/tags', ah(async (req, res) => res.json(await Etiqueta.listar(req.usuarioId))));
r.post('/tags', ah(async (req, res) => res.status(201).json(await Etiqueta.criar(req.usuarioId, req.body))));
r.get('/tags/:id', ah(async (req, res) => res.json(await Etiqueta.buscar(req.params.id, req.usuarioId))));
r.put('/tags/:id', ah(async (req, res) => res.json(await Etiqueta.atualizar(req.params.id, req.usuarioId, req.body))));
r.delete('/tags/:id', ah(async (req, res) => { await Etiqueta.excluir(req.params.id, req.usuarioId); res.status(204).end(); }));

export default r;
