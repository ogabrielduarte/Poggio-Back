const jwt = require('jsonwebtoken');
const config = require('../config');

function gerarToken(usuario) {
  return jwt.sign({ sub: usuario.id }, config.jwtSecret, { expiresIn: config.jwtExpiraEm });
}

function autenticar(req, res, next) {
  const cabecalho = req.headers.authorization || '';
  const [tipo, token] = cabecalho.split(' ');
  if (tipo !== 'Bearer' || !token) {
    return res.status(401).json({ erro: 'Autenticação necessária.' });
  }
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    req.usuarioId = Number(payload.sub);
    next();
  } catch {
    res.status(401).json({ erro: 'Sessão inválida ou expirada.' });
  }
}

module.exports = { gerarToken, autenticar };
