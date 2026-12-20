/** Erro previsível, com status HTTP e mensagem em português para o usuário. */
export default class ErroNegocio extends Error {
  constructor(mensagem, status = 400) {
    super(mensagem);
    this.status = status;
  }
}
