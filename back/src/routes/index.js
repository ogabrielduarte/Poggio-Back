const express = require('express');
const { autenticar } = require('../middleware/auth');
const auth = require('../controllers/AuthController');
const notas = require('../controllers/NotaController');

const router = express.Router();

router.post('/auth/registro', auth.registro);
router.post('/auth/login', auth.login);
router.get('/auth/eu', autenticar, auth.eu);

router.get('/notas', autenticar, notas.listar);
router.post('/notas', autenticar, notas.criar);
router.post('/notas/sincronizar', autenticar, notas.sincronizar); // antes de /:id
router.get('/notas/:id', autenticar, notas.buscar);
router.put('/notas/:id', autenticar, notas.atualizar);
router.delete('/notas/:id', autenticar, notas.excluir);

router.get('/saude', (req, res) => res.json({ ok: true }));

module.exports = router;
