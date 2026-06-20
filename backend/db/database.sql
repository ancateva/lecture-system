SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS sistema_palestras
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE sistema_palestras;

CREATE TABLE IF NOT EXISTS usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(100) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  senha VARCHAR(255) NOT NULL,
  perfil ENUM('admin', 'usuario') NOT NULL DEFAULT 'usuario',
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS palestras (
  id INT AUTO_INCREMENT PRIMARY KEY,
  titulo VARCHAR(150) NOT NULL,
  descricao TEXT NOT NULL,
  local VARCHAR(150) NOT NULL,
  data DATETIME NOT NULL,
  palestrante VARCHAR(120) NOT NULL,
  valor DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  capacidade INT NOT NULL DEFAULT 30,
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS inscricoes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT NOT NULL,
  palestra_id INT NOT NULL,
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  token CHAR(5) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  certificado_retirado BOOLEAN NOT NULL DEFAULT FALSE,
  certificado_emitido_em DATETIME NULL,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
  FOREIGN KEY (palestra_id) REFERENCES palestras(id) ON DELETE CASCADE,
  UNIQUE KEY uk_usuario_palestra (usuario_id, palestra_id),
  UNIQUE KEY uk_inscricao_token (token)
);

CREATE TABLE IF NOT EXISTS tokens_emitidos (
  token CHAR(5) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  inscricao_id INT NULL,
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE palestras
  ADD COLUMN IF NOT EXISTS valor DECIMAL(10,2) NOT NULL DEFAULT 0.00 AFTER palestrante;

ALTER TABLE palestras
  ADD COLUMN IF NOT EXISTS capacidade INT NOT NULL DEFAULT 30 AFTER valor;

ALTER TABLE inscricoes
  ADD COLUMN IF NOT EXISTS token CHAR(5) CHARACTER SET ascii COLLATE ascii_bin NULL AFTER criado_em;

ALTER TABLE inscricoes
  ADD COLUMN IF NOT EXISTS certificado_retirado BOOLEAN NOT NULL DEFAULT FALSE AFTER token;

ALTER TABLE inscricoes
  ADD COLUMN IF NOT EXISTS certificado_emitido_em DATETIME NULL AFTER certificado_retirado;

INSERT INTO palestras (id, titulo, descricao, local, data, palestrante, valor, capacidade)
VALUES
  (1, 'Introdução ao Desenvolvimento Web', 'Palestra sobre os conceitos iniciais de criação de sistemas web, abordando frontend, backend, banco de dados e integração por API REST.', 'Auditório Principal', '2026-06-20 19:00:00', 'Mariana Alves', 0.00, 80),
  (2, 'Angular na Prática', 'Apresentação prática sobre criação de componentes, rotas, formulários reativos e comunicação com APIs utilizando Angular.', 'Laboratório de Informática 2', '2026-06-22 18:30:00', 'Carlos Henrique Souza', 30.00, 35),
  (3, 'APIs REST com Node.js e Express', 'Evento voltado à construção de APIs REST, explicando rotas, controllers, middlewares, validações e integração com banco de dados.', 'Sala 305', '2026-06-24 20:00:00', 'Fernanda Lima', 55.00, 45),
  (4, 'Banco de Dados MySQL para Sistemas Web', 'Palestra sobre modelagem de dados, criação de tabelas, relacionamentos, comandos SQL e persistência de informações em sistemas web.', 'Auditório B', '2026-06-26 19:30:00', 'Roberto Martins', 0.00, 60),
  (5, 'Segurança em Aplicações Web', 'Discussão sobre boas práticas de segurança, criptografia de senhas, autenticação, autorização e proteção contra acessos indevidos.', 'Sala Multimídia', '2026-06-28 18:00:00', 'Juliana Costa', 30.00, 40),
  (6, 'Angular e APIs REST', 'Palestra sobre integração Angular com backend Node.js e Express.', 'Auditório Principal', '2026-06-30 19:00:00', 'Maria Souza', 0.00, 70),
  (7, 'Segurança com JWT e Bcrypt', 'Boas práticas com autenticação, JWT, bcrypt e validação de dados.', 'Sala 204', '2026-07-02 20:00:00', 'Carlos Lima', 0.00, 30),
  (8, 'Carreira Full Stack na Prática', 'Palestra sobre mercado, projetos reais e preparação para atuar como desenvolvedor full stack.', 'Laboratório de Informática', '2026-07-04 19:30:00', 'Fernanda Rocha', 50.00, 25)
ON DUPLICATE KEY UPDATE
  titulo = VALUES(titulo),
  descricao = VALUES(descricao),
  local = VALUES(local),
  data = VALUES(data),
  palestrante = VALUES(palestrante),
  valor = VALUES(valor),
  capacidade = VALUES(capacidade);
