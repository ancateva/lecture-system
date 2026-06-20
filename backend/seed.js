require('dotenv').config();

const bcrypt = require('bcrypt');
const crypto = require('crypto');
const pool = require('./db/connection');

const TOKEN_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

function gerarTokenPresenca() {
  let token = '';

  for (let i = 0; i < 5; i += 1) {
    token += TOKEN_CHARS[crypto.randomInt(0, TOKEN_CHARS.length)];
  }

  return token;
}

async function migrarTokensInscricoes() {
  await pool.execute(`
    CREATE TABLE IF NOT EXISTS tokens_emitidos (
      token CHAR(5) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
      inscricao_id INT NULL,
      criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await pool.execute(`
    ALTER TABLE inscricoes
    ADD COLUMN IF NOT EXISTS token CHAR(5) CHARACTER SET ascii COLLATE ascii_bin NULL AFTER criado_em
  `);
  await pool.execute(`
    ALTER TABLE inscricoes
    ADD COLUMN IF NOT EXISTS certificado_retirado BOOLEAN NOT NULL DEFAULT FALSE AFTER token
  `);
  await pool.execute(`
    ALTER TABLE inscricoes
    ADD COLUMN IF NOT EXISTS certificado_emitido_em DATETIME NULL AFTER certificado_retirado
  `);

  const [inscricoes] = await pool.execute(
    'SELECT id, token FROM inscricoes ORDER BY id'
  );
  const [tokensRegistrados] = await pool.execute(
    'SELECT token, inscricao_id FROM tokens_emitidos'
  );
  const registroPorToken = new Map(
    tokensRegistrados.map((registro) => [registro.token, Number(registro.inscricao_id)])
  );
  const tokensNasInscricoes = new Set();

  for (const inscricao of inscricoes) {
    const tokenAtual = String(inscricao.token || '');
    const tokenValido = /^[A-Z0-9]{5}$/.test(tokenAtual);
    const registroAtual = registroPorToken.get(tokenAtual);
    const podeManter = tokenValido
      && !tokensNasInscricoes.has(tokenAtual)
      && (registroAtual === undefined || registroAtual === Number(inscricao.id));

    if (podeManter) {
      await pool.execute(
        `INSERT INTO tokens_emitidos (token, inscricao_id)
         VALUES (?, ?)
         ON DUPLICATE KEY UPDATE inscricao_id = VALUES(inscricao_id)`,
        [tokenAtual, inscricao.id]
      );
      tokensNasInscricoes.add(tokenAtual);
      continue;
    }

    let tokenReservado = false;

    while (!tokenReservado) {
      const token = gerarTokenPresenca();

      try {
        await pool.execute(
          'INSERT INTO tokens_emitidos (token, inscricao_id) VALUES (?, ?)',
          [token, inscricao.id]
        );
        await pool.execute(
          'UPDATE inscricoes SET token = ? WHERE id = ?',
          [token, inscricao.id]
        );
        tokensNasInscricoes.add(token);
        tokenReservado = true;
      } catch (error) {
        if (error.code !== 'ER_DUP_ENTRY') {
          throw error;
        }
      }
    }
  }

  const [indices] = await pool.execute(`
    SELECT INDEX_NAME
    FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'inscricoes'
      AND INDEX_NAME = 'uk_inscricao_token'
  `);

  if (indices.length === 0) {
    await pool.execute(
      'ALTER TABLE inscricoes ADD UNIQUE KEY uk_inscricao_token (token)'
    );
  }

  await pool.execute(`
    ALTER TABLE inscricoes
    MODIFY token CHAR(5) CHARACTER SET ascii COLLATE ascii_bin NOT NULL
  `);
}

async function seed() {
  const senhaAdminHash = await bcrypt.hash('admin123456', 10);
  const senhaUsuarioHash = await bcrypt.hash('usuario123456', 10);

  await pool.execute(`
    ALTER TABLE palestras
    ADD COLUMN IF NOT EXISTS valor DECIMAL(10,2) NOT NULL DEFAULT 0.00 AFTER palestrante
  `);
  await pool.execute(`
    ALTER TABLE palestras
    ADD COLUMN IF NOT EXISTS capacidade INT NOT NULL DEFAULT 30 AFTER valor
  `);
  await migrarTokensInscricoes();

  const usuarios = [
    {
      nome: 'Administrador',
      email: 'admin@palestras.com',
      senha: senhaAdminHash,
      perfil: 'admin'
    },
    {
      nome: 'Usu\u00e1rio Teste',
      email: 'usuario@palestras.com',
      senha: senhaUsuarioHash,
      perfil: 'usuario'
    }
  ];

  const palestras = [
    {
      id: 1,
      titulo: 'Introdu\u00e7\u00e3o ao Desenvolvimento Web',
      descricao: 'Palestra sobre os conceitos iniciais de cria\u00e7\u00e3o de sistemas web, abordando frontend, backend, banco de dados e integra\u00e7\u00e3o por API REST.',
      local: 'Audit\u00f3rio Principal',
      data: '2026-06-20 19:00:00',
      palestrante: 'Mariana Alves',
      valor: 0,
      capacidade: 80
    },
    {
      id: 2,
      titulo: 'Angular na Pr\u00e1tica',
      descricao: 'Apresenta\u00e7\u00e3o pr\u00e1tica sobre cria\u00e7\u00e3o de componentes, rotas, formul\u00e1rios reativos e comunica\u00e7\u00e3o com APIs utilizando Angular.',
      local: 'Laborat\u00f3rio de Inform\u00e1tica 2',
      data: '2026-06-22 18:30:00',
      palestrante: 'Carlos Henrique Souza',
      valor: 30,
      capacidade: 35
    },
    {
      id: 3,
      titulo: 'APIs REST com Node.js e Express',
      descricao: 'Evento voltado \u00e0 constru\u00e7\u00e3o de APIs REST, explicando rotas, controllers, middlewares, valida\u00e7\u00f5es e integra\u00e7\u00e3o com banco de dados.',
      local: 'Sala 305',
      data: '2026-06-24 20:00:00',
      palestrante: 'Fernanda Lima',
      valor: 55,
      capacidade: 45
    },
    {
      id: 4,
      titulo: 'Banco de Dados MySQL para Sistemas Web',
      descricao: 'Palestra sobre modelagem de dados, cria\u00e7\u00e3o de tabelas, relacionamentos, comandos SQL e persist\u00eancia de informa\u00e7\u00f5es em sistemas web.',
      local: 'Audit\u00f3rio B',
      data: '2026-06-26 19:30:00',
      palestrante: 'Roberto Martins',
      valor: 0,
      capacidade: 60
    },
    {
      id: 5,
      titulo: 'Seguran\u00e7a em Aplica\u00e7\u00f5es Web',
      descricao: 'Discuss\u00e3o sobre boas pr\u00e1ticas de seguran\u00e7a, criptografia de senhas, autentica\u00e7\u00e3o, autoriza\u00e7\u00e3o e prote\u00e7\u00e3o contra acessos indevidos.',
      local: 'Sala Multim\u00eddia',
      data: '2026-06-28 18:00:00',
      palestrante: 'Juliana Costa',
      valor: 30,
      capacidade: 40
    },
    {
      id: 6,
      titulo: 'Angular e APIs REST',
      descricao: 'Palestra sobre integra\u00e7\u00e3o Angular com backend Node.js e Express.',
      local: 'Audit\u00f3rio Principal',
      data: '2026-06-30 19:00:00',
      palestrante: 'Maria Souza',
      valor: 0,
      capacidade: 70
    },
    {
      id: 7,
      titulo: 'Seguran\u00e7a com JWT e Bcrypt',
      descricao: 'Boas pr\u00e1ticas com autentica\u00e7\u00e3o, JWT, bcrypt e valida\u00e7\u00e3o de dados.',
      local: 'Sala 204',
      data: '2026-07-02 20:00:00',
      palestrante: 'Carlos Lima',
      valor: 0,
      capacidade: 30
    },
    {
      id: 8,
      titulo: 'Carreira Full Stack na Pr\u00e1tica',
      descricao: 'Palestra sobre mercado, projetos reais e prepara\u00e7\u00e3o para atuar como desenvolvedor full stack.',
      local: 'Laborat\u00f3rio de Inform\u00e1tica',
      data: '2026-07-04 19:30:00',
      palestrante: 'Fernanda Rocha',
      valor: 50,
      capacidade: 25
    }
  ];

  for (const usuario of usuarios) {
    await pool.execute(
      `INSERT INTO usuarios (nome, email, senha, perfil)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
        nome = VALUES(nome),
        senha = VALUES(senha),
        perfil = VALUES(perfil)`,
      [usuario.nome, usuario.email, usuario.senha, usuario.perfil]
    );
  }

  for (const palestra of palestras) {
    await pool.execute(
      `INSERT INTO palestras (id, titulo, descricao, local, data, palestrante, valor, capacidade)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
        titulo = VALUES(titulo),
        descricao = VALUES(descricao),
        local = VALUES(local),
        data = VALUES(data),
        palestrante = VALUES(palestrante),
        valor = VALUES(valor),
        capacidade = VALUES(capacidade)`,
      [
        palestra.id,
        palestra.titulo,
        palestra.descricao,
        palestra.local,
        palestra.data,
        palestra.palestrante,
        palestra.valor,
        palestra.capacidade
      ]
    );
  }

  console.log('Usuarios e palestras de teste criados com sucesso.');
  await pool.end();
}

seed().catch((error) => {
  console.error('Erro ao executar seed:', error);
  process.exit(1);
});
