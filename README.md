# ConectaPalestras

Sistema web para cadastro de palestras

## Arquitetura

- Frontend: Angular standalone, HttpClient, Bootstrap.
- Backend: Node.js + Express com API REST.
- Banco de dados: MySQL local, banco `sistema_palestras`.
- Frontend em `http://localhost:4200`.
- Backend em `http://localhost:3000`.

## Tecnologias

- Angular
- Bootstrap
- Node.js
- Express
- MySQL com `mysql2`
- `bcrypt` para criptografia de senhas
- `jsonwebtoken` para autenticação JWT
- `dotenv` para variáveis de ambiente

## Configuração do backend

Entre na pasta do backend:

```bash
cd backend
npm install
```

Crie o arquivo `.env` copiando o exemplo:

```bash
copy .env.example .env
```

Conteúdo esperado:

```env
PORT=3000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=sistema_palestras
JWT_SECRET=troque_esta_chave
```

Depois de criar o banco, execute o seed para criar usuários de teste com senha criptografada:

```bash
npm run seed
```

Rodar backend:

```bash
npm start
```

Ou:

```bash
node server.js
```

## Configuração do frontend

Entre na pasta do frontend:

```bash
cd frontend
npm install
ng serve
```

Acesse:

```text
http://localhost:4200
```

## Usuários de teste

Administrador:

- E-mail: `admin@palestras.com`
- Senha: `admin123456`
- Perfil: `admin`

Usuário comum:

- E-mail: `usuario@palestras.com`
- Senha: `usuario123456`
- Perfil: `usuario`

## Rotas da API

Autenticação:

- `POST /api/auth/cadastro`
- `POST /api/auth/login`
- `GET /api/auth/me`

Palestras:

- `GET /api/palestras`
- `GET /api/palestras/:id`
- `POST /api/palestras` somente admin
- `PUT /api/palestras/:id` somente admin
- `DELETE /api/palestras/:id` somente admin

Inscrições:

- `POST /api/inscricoes`
- `GET /api/inscricoes/minhas`
- `DELETE /api/inscricoes/:palestraId`

