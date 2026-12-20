import Usuario from '../classes/business/Usuario.js';
import ErroNegocio from '../classes/business/ErroNegocio.js';

/** Repassa erros de funções async para o tratador de erros do Express. */
export const ah = fn => (req, res, next) => fn(req, res, next).catch(next);

export function autenticar(req, _res, next) {
  const [tipo, token] = (req.headers.authorization ?? '').split(' ');
  if (tipo !== 'Bearer' || !token) return next(new ErroNegocio('Faça login para continuar.', 401));
  try { req.usuarioId = Usuario.verificarToken(token); next(); }
  catch (e) { next(e); }
}

export function tratarErros(err, _req, res, _next) {
  if (err instanceof ErroNegocio) return res.status(err.status).json({ message: err.message });
  if (err.type === 'entity.too.large') return res.status(413).json({ message: 'Conteúdo grande demais.' });
  if (err.code === '22P02') return res.status(400).json({ message: 'Dados inválidos.' }); // uuid/número malformado
  console.error(err);
  res.status(500).json({ message: 'Erro interno. Tente novamente em instantes.' });
}