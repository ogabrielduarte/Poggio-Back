const Usuario = require('../classes/business/Usuario');
const ErroNegocio = require('../classes/business/ErroNegocio');
const UsuarioDAO = require('../classes/persistence/UsuarioDAO');
const { gerarToken } = require('../middleware/auth');

const usuarioDAO = new UsuarioDAO();

// POST /api/auth/registro  { nome, email, senha }
async function registro(req, res, next) {
  try {
    const usuario = await Usuario.criar(req.body || {});
    const salvo = usuarioDAO.inserir(usuario);
    res.status(201).json({ token: gerarToken(salvo), usuario: salvo });
  } catch (e) {
    next(e);
  }
}

// POST /api/auth/login  { email, senha }
async function login(req, res, next) {
  try {
    const { email, senha } = req.body || {};
    const usuario = usuarioDAO.buscarPorEmail(email);
    const ok = usuario && (await usuario.verificarSenha(senha));
    if (!ok) throw new ErroNegocio('E-mail ou senha incorretos.', 401);
    res.json({ token: gerarToken(usuario), usuario });
  } catch (e) {
    next(e);
  }
}

// GET /api/auth/eu
function eu(req, res, next) {
  try {
    const usuario = usuarioDAO.buscarPorId(req.usuarioId);
    if (!usuario) throw new ErroNegocio('Usuário não encontrado.', 401);
    res.json({ usuario });
  } catch (e) {
    next(e);
  }
}

module.exports = { registro, login, eu };
