function isEmailValido(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

function campoObrigatorio(valor) {
  return valor !== undefined && valor !== null && String(valor).trim() !== '';
}

function isDataValida(data) {
  return campoObrigatorio(data) && !Number.isNaN(new Date(data).getTime());
}

function validarCadastro({ nome, email, senha }) {
  if (!campoObrigatorio(nome) || String(nome).trim().length < 3) {
    return 'Nome é obrigatório e deve ter pelo menos 3 caracteres.';
  }

  if (!campoObrigatorio(email) || !isEmailValido(email)) {
    return 'E-mail obrigatório e válido.';
  }

  if (!campoObrigatorio(senha) || String(senha).length < 8) {
    return 'Senha é obrigatória e deve ter pelo menos 8 caracteres.';
  }

  return null;
}

function validarPalestra({ titulo, descricao, local, data, palestrante, valor, capacidade }) {
  if (!campoObrigatorio(titulo) || String(titulo).trim().length < 3) {
    return 'Título é obrigatório e deve ter pelo menos 3 caracteres.';
  }

  if (!campoObrigatorio(descricao) || String(descricao).trim().length < 10) {
    return 'Descrição é obrigatória e deve ter pelo menos 10 caracteres.';
  }

  if (!campoObrigatorio(local)) {
    return 'Local é obrigatório.';
  }

  if (!isDataValida(data)) {
    return 'Data e hora devem ser válidas.';
  }

  if (!campoObrigatorio(palestrante) || String(palestrante).trim().length < 3) {
    return 'Palestrante é obrigatório e deve ter pelo menos 3 caracteres.';
  }

  if (valor !== undefined && valor !== null && valor !== '' && Number(valor) < 0) {
    return 'Valor da palestra não pode ser negativo.';
  }

  if (!Number.isInteger(Number(capacidade)) || Number(capacidade) < 1) {
    return 'Capacidade deve ser um número inteiro maior que zero.';
  }

  return null;
}

module.exports = {
  campoObrigatorio,
  isEmailValido,
  validarCadastro,
  validarPalestra
};
