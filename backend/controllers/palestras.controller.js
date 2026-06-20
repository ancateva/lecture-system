const pool = require('../db/connection');
const { validarPalestra } = require('../utils/validators');

function normalizarDataMysql(data) {
  const valor = String(data).trim();

  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(valor)) {
    return `${valor.replace('T', ' ')}:00`;
  }

  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(valor)) {
    return valor.replace('T', ' ');
  }

  return new Date(valor).toISOString().slice(0, 19).replace('T', ' ');
}

function normalizarValor(valor) {
  if (valor === undefined || valor === null || valor === '') {
    return 0;
  }

  return Number(valor);
}

function normalizarCapacidade(capacidade) {
  return Number(capacidade || 1);
}

async function listar(req, res) {
  const [palestras] = await pool.execute(`
    SELECT p.id, p.titulo, p.descricao, p.local, p.data, p.palestrante, p.valor, p.capacidade, p.criado_em,
      COUNT(i.id) AS total_inscritos
    FROM palestras p
    LEFT JOIN inscricoes i ON i.palestra_id = p.id
    GROUP BY p.id, p.titulo, p.descricao, p.local, p.data, p.palestrante, p.valor, p.capacidade, p.criado_em
    ORDER BY p.data ASC
  `);

  return res.json(palestras);
}

async function buscarPorId(req, res) {
  const [palestras] = await pool.execute(`
    SELECT p.id, p.titulo, p.descricao, p.local, p.data, p.palestrante, p.valor, p.capacidade, p.criado_em,
      COUNT(i.id) AS total_inscritos
    FROM palestras p
    LEFT JOIN inscricoes i ON i.palestra_id = p.id
    WHERE p.id = ?
    GROUP BY p.id, p.titulo, p.descricao, p.local, p.data, p.palestrante, p.valor, p.capacidade, p.criado_em
  `, [req.params.id]);

  if (palestras.length === 0) {
    return res.status(404).json({ message: 'Palestra não encontrada.' });
  }

  return res.json(palestras[0]);
}

async function criar(req, res) {
  const erroValidacao = validarPalestra(req.body);

  if (erroValidacao) {
    return res.status(400).json({ message: erroValidacao });
  }

  const { titulo, descricao, local, data, palestrante } = req.body;
  const valor = normalizarValor(req.body.valor);
  const capacidade = normalizarCapacidade(req.body.capacidade);
  const [resultado] = await pool.execute(
    'INSERT INTO palestras (titulo, descricao, local, data, palestrante, valor, capacidade) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [titulo.trim(), descricao.trim(), local.trim(), normalizarDataMysql(data), palestrante.trim(), valor, capacidade]
  );

  return res.status(201).json({ message: 'Palestra cadastrada com sucesso.', id: resultado.insertId });
}

async function atualizar(req, res) {
  const erroValidacao = validarPalestra(req.body);

  if (erroValidacao) {
    return res.status(400).json({ message: erroValidacao });
  }

  const { titulo, descricao, local, data, palestrante } = req.body;
  const valor = normalizarValor(req.body.valor);
  const capacidade = normalizarCapacidade(req.body.capacidade);
  const [resultado] = await pool.execute(
    'UPDATE palestras SET titulo = ?, descricao = ?, local = ?, data = ?, palestrante = ?, valor = ?, capacidade = ? WHERE id = ?',
    [titulo.trim(), descricao.trim(), local.trim(), normalizarDataMysql(data), palestrante.trim(), valor, capacidade, req.params.id]
  );

  if (resultado.affectedRows === 0) {
    return res.status(404).json({ message: 'Palestra não encontrada.' });
  }

  return res.json({ message: 'Palestra atualizada com sucesso.' });
}

async function remover(req, res) {
  const [resultado] = await pool.execute('DELETE FROM palestras WHERE id = ?', [req.params.id]);

  if (resultado.affectedRows === 0) {
    return res.status(404).json({ message: 'Palestra não encontrada.' });
  }

  return res.json({ message: 'Palestra excluída com sucesso.' });
}

module.exports = {
  listar,
  buscarPorId,
  criar,
  atualizar,
  remover
};
