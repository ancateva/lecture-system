const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../db/connection');
const { validarCadastro, isEmailValido, campoObrigatorio } = require('../utils/validators');

function gerarToken(usuario) {
  return jwt.sign(
    { id: usuario.id, nome: usuario.nome, email: usuario.email, perfil: usuario.perfil },
    process.env.JWT_SECRET || 'troque_esta_chave',
    { expiresIn: '24h' }
  );
}

async function cadastro(req, res) {
  const erroValidacao = validarCadastro(req.body);

  if (erroValidacao) {
    return res.status(400).json({ message: erroValidacao });
  }

  const nome = req.body.nome.trim();
  const email = req.body.email.trim().toLowerCase();
  const senhaHash = await bcrypt.hash(req.body.senha, 10);

  try {
    const [existentes] = await pool.execute('SELECT id FROM usuarios WHERE email = ?', [email]);

    if (existentes.length > 0) {
      return res.status(409).json({ message: 'Este e-mail já está cadastrado.' });
    }

    await pool.execute(
      'INSERT INTO usuarios (nome, email, senha, perfil) VALUES (?, ?, ?, ?)',
      [nome, email, senhaHash, 'usuario']
    );

    return res.status(201).json({ message: 'Usuário cadastrado com sucesso.' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Erro ao cadastrar usuário.' });
  }
}

async function login(req, res) {
  const email = String(req.body.email || '').trim().toLowerCase();
  const senha = String(req.body.senha || '');

  if (!campoObrigatorio(email) || !isEmailValido(email) || !campoObrigatorio(senha)) {
    return res.status(400).json({ message: 'Informe e-mail e senha válidos.' });
  }

  const [usuarios] = await pool.execute(
    'SELECT id, nome, email, senha, perfil FROM usuarios WHERE email = ?',
    [email]
  );

  if (usuarios.length === 0) {
    return res.status(401).json({ message: 'E-mail ou senha inválidos.' });
  }

  const usuario = usuarios[0];
  const senhaCorreta = await bcrypt.compare(senha, usuario.senha);

  if (!senhaCorreta) {
    return res.status(401).json({ message: 'E-mail ou senha inválidos.' });
  }

  const usuarioSeguro = {
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    perfil: usuario.perfil
  };

  return res.json({
    message: 'Login realizado com sucesso',
    token: gerarToken(usuarioSeguro),
    usuario: usuarioSeguro
  });
}

async function me(req, res) {
  const [usuarios] = await pool.execute(
    'SELECT id, nome, email, perfil, criado_em FROM usuarios WHERE id = ?',
    [req.usuario.id]
  );

  if (usuarios.length === 0) {
    return res.status(404).json({ message: 'Usuário não encontrado.' });
  }

  return res.json(usuarios[0]);
}

module.exports = {
  cadastro,
  login,
  me
};
