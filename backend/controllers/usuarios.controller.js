const pool = require('../db/connection');

async function listar(req, res) {
  const [usuarios] = await pool.execute(
    'SELECT id, nome, email, perfil, criado_em FROM usuarios ORDER BY nome'
  );

  return res.json(usuarios);
}

module.exports = {
  listar
};
