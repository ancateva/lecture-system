const jwt = require('jsonwebtoken');

function autenticar(req, res, next) {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Token de autenticação não informado.' });
  }

  const token = header.replace('Bearer ', '');

  try {
    req.usuario = jwt.verify(token, process.env.JWT_SECRET || 'troque_esta_chave');
    return next();
  } catch (error) {
    return res.status(401).json({ message: 'Token inválido ou expirado.' });
  }
}

module.exports = autenticar;
