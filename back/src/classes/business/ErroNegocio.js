// Erro de regra de negócio, com código HTTP associado.
class ErroNegocio extends Error {
  constructor(mensagem, status = 400) {
    super(mensagem);
    this.name = 'ErroNegocio';
    this.status = status;
  }
}

module.exports = ErroNegocio;
