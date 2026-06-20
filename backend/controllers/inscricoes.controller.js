const crypto = require('crypto');
const pool = require('../db/connection');

const TOKEN_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

function gerarTokenPresenca() {
  let token = '';

  for (let i = 0; i < 5; i += 1) {
    token += TOKEN_CHARS[crypto.randomInt(0, TOKEN_CHARS.length)];
  }

  return token;
}

async function criar(req, res) {
  const palestraId = Number(req.body.palestra_id);

  if (!Number.isInteger(palestraId) || palestraId <= 0) {
    return res.status(400).json({ message: 'Informe uma palestra válida.' });
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [palestras] = await connection.execute(
      'SELECT id, capacidade FROM palestras WHERE id = ? FOR UPDATE',
      [palestraId]
    );

    if (palestras.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Palestra não encontrada.' });
    }

    const [existentes] = await connection.execute(
      'SELECT id FROM inscricoes WHERE usuario_id = ? AND palestra_id = ?',
      [req.usuario.id, palestraId]
    );

    if (existentes.length > 0) {
      await connection.rollback();
      return res.status(409).json({ message: 'Você já está inscrito nesta palestra.' });
    }

    const [totais] = await connection.execute(
      'SELECT COUNT(*) AS total_inscritos FROM inscricoes WHERE palestra_id = ?',
      [palestraId]
    );

    if (Number(totais[0].total_inscritos) >= Number(palestras[0].capacidade)) {
      await connection.rollback();
      return res.status(409).json({ message: 'capacidade esgoatada' });
    }

    for (let tentativa = 0; tentativa < 20; tentativa += 1) {
      const token = gerarTokenPresenca();

      try {
        await connection.execute(
          'INSERT INTO tokens_emitidos (token) VALUES (?)',
          [token]
        );
      } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
          continue;
        }

        throw error;
      }

      try {
        const [resultado] = await connection.execute(
          'INSERT INTO inscricoes (usuario_id, palestra_id, token) VALUES (?, ?, ?)',
          [req.usuario.id, palestraId, token]
        );

        await connection.execute(
          'UPDATE tokens_emitidos SET inscricao_id = ? WHERE token = ?',
          [resultado.insertId, token]
        );
        await connection.commit();

        return res.status(201).json({ message: 'Inscrição realizada com sucesso.' });
      } catch (error) {
        throw error;
      }
    }

    await connection.rollback();
    return res.status(500).json({ message: 'Não foi possível gerar um token único para a inscrição.' });
  } catch (error) {
    await connection.rollback();

    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Você já está inscrito nesta palestra.' });
    }

    console.error(error);
    return res.status(500).json({ message: 'Erro ao realizar inscrição.' });
  } finally {
    connection.release();
  }
}

async function minhas(req, res) {
  const [inscricoes] = await pool.execute(`
    SELECT i.id AS inscricao_id, i.criado_em AS inscrito_em,
      i.certificado_retirado, i.certificado_emitido_em,
      p.id, p.titulo, p.descricao, p.local, p.data, p.palestrante, p.valor, p.capacidade,
      (
        SELECT COUNT(*)
        FROM inscricoes i2
        WHERE i2.palestra_id = p.id
      ) AS total_inscritos
    FROM inscricoes i
    INNER JOIN palestras p ON p.id = i.palestra_id
    WHERE i.usuario_id = ?
    ORDER BY p.data ASC
  `, [req.usuario.id]);

  return res.json(inscricoes);
}

async function emitirCertificado(req, res) {
  const palestraId = Number(req.params.palestraId);
  const token = String(req.body.token || '').trim().toUpperCase();

  if (!Number.isInteger(palestraId) || palestraId <= 0) {
    return res.status(400).json({ message: 'Informe uma palestra válida.' });
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [inscricoes] = await connection.execute(`
      SELECT i.id AS inscricao_id, i.token, i.certificado_retirado, i.certificado_emitido_em,
        u.nome, u.email,
        p.id AS palestra_id, p.titulo, p.descricao, p.local, p.data, p.palestrante
      FROM inscricoes i
      INNER JOIN usuarios u ON u.id = i.usuario_id
      INNER JOIN palestras p ON p.id = i.palestra_id
      WHERE i.usuario_id = ? AND i.palestra_id = ?
      FOR UPDATE
    `, [req.usuario.id, palestraId]);

    if (inscricoes.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Inscrição não encontrada para esta palestra.' });
    }

    const inscricao = inscricoes[0];
    const primeiraEmissao = !Boolean(inscricao.certificado_retirado);

    if (new Date(inscricao.data).getTime() > Date.now()) {
      await connection.rollback();
      return res.status(409).json({ message: 'O certificado ficará disponível após a realização da palestra.' });
    }

    if (primeiraEmissao && !/^[A-Z0-9]{5}$/.test(token)) {
      await connection.rollback();
      return res.status(400).json({ message: 'Informe o token de presença com 5 caracteres.' });
    }

    if (primeiraEmissao) {
      const tokenInformado = Buffer.from(token, 'utf8');
      const tokenRegistrado = Buffer.from(String(inscricao.token), 'utf8');
      const tokenCorreto = tokenInformado.length === tokenRegistrado.length
        && crypto.timingSafeEqual(tokenInformado, tokenRegistrado);

      if (!tokenCorreto) {
        await connection.rollback();
        return res.status(400).json({ message: 'Token de presença inválido para esta palestra.' });
      }
    }

    await connection.execute(`
      UPDATE inscricoes
      SET certificado_retirado = TRUE,
          certificado_emitido_em = COALESCE(certificado_emitido_em, CURRENT_TIMESTAMP)
      WHERE id = ?
    `, [inscricao.inscricao_id]);

    const [atualizadas] = await connection.execute(
      'SELECT certificado_emitido_em FROM inscricoes WHERE id = ?',
      [inscricao.inscricao_id]
    );

    await connection.commit();

    const codigoValidacao = crypto
      .createHash('sha256')
      .update(`${inscricao.inscricao_id}:${inscricao.palestra_id}:${inscricao.token}`)
      .digest('hex')
      .slice(0, 16)
      .toUpperCase();

    return res.json({
      message: primeiraEmissao ? 'Presença confirmada. Certificado emitido com sucesso.' : '',
      primeira_emissao: primeiraEmissao,
      certificado: {
        inscricao_id: inscricao.inscricao_id,
        participante: inscricao.nome,
        email: inscricao.email,
        palestra_id: inscricao.palestra_id,
        titulo: inscricao.titulo,
        descricao: inscricao.descricao,
        local: inscricao.local,
        data: inscricao.data,
        palestrante: inscricao.palestrante,
        emitido_em: atualizadas[0].certificado_emitido_em,
        codigo_validacao: codigoValidacao
      }
    });
  } catch (error) {
    await connection.rollback();
    console.error(error);
    return res.status(500).json({ message: 'Não foi possível emitir o certificado.' });
  } finally {
    connection.release();
  }
}

async function listarPorPalestra(req, res) {
  const palestraId = Number(req.params.palestraId);

  if (!Number.isInteger(palestraId) || palestraId <= 0) {
    return res.status(400).json({ message: 'Informe uma palestra válida.' });
  }

  const [palestras] = await pool.execute(
    'SELECT id, titulo FROM palestras WHERE id = ?',
    [palestraId]
  );

  if (palestras.length === 0) {
    return res.status(404).json({ message: 'Palestra não encontrada.' });
  }

  const [participantes] = await pool.execute(`
    SELECT u.id, u.nome, u.email, i.criado_em AS inscrito_em, i.token,
      i.certificado_retirado
    FROM inscricoes i
    INNER JOIN usuarios u ON u.id = i.usuario_id
    WHERE i.palestra_id = ?
    ORDER BY u.nome ASC
  `, [palestraId]);

  return res.json({
    palestra: palestras[0],
    total: participantes.length,
    participantes
  });
}

async function atualizarCertificado(req, res) {
  const palestraId = Number(req.params.palestraId);
  const usuarioId = Number(req.params.usuarioId);
  const retirado = req.body.retirado === true;

  if (!Number.isInteger(palestraId) || palestraId <= 0 || !Number.isInteger(usuarioId) || usuarioId <= 0) {
    return res.status(400).json({ message: 'Inscrição inválida.' });
  }

  const [resultado] = await pool.execute(
    `UPDATE inscricoes
     SET certificado_retirado = ?
     WHERE palestra_id = ? AND usuario_id = ?`,
    [retirado, palestraId, usuarioId]
  );

  if (resultado.affectedRows === 0) {
    return res.status(404).json({ message: 'Inscrição não encontrada.' });
  }

  return res.json({ message: 'Situação do certificado atualizada com sucesso.' });
}

async function cancelar(req, res) {
  const palestraId = Number(req.params.palestraId);

  if (!Number.isInteger(palestraId) || palestraId <= 0) {
    return res.status(400).json({ message: 'Informe uma palestra válida.' });
  }

  const [resultado] = await pool.execute(
    'DELETE FROM inscricoes WHERE usuario_id = ? AND palestra_id = ?',
    [req.usuario.id, palestraId]
  );

  if (resultado.affectedRows === 0) {
    return res.status(404).json({ message: 'Inscrição não encontrada.' });
  }

  return res.json({ message: 'Inscrição cancelada com sucesso.' });
}

module.exports = {
  criar,
  minhas,
  emitirCertificado,
  listarPorPalestra,
  cancelar
};
