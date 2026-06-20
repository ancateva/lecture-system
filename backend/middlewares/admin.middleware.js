function somenteAdmin(req, res, next) {
  if (!req.usuario || req.usuario.perfil !== 'admin') {
    return res.status(403).json({ message: 'Acesso permitido apenas para administradores.' });
  }

  return next();
}

module.exports = somenteAdmin;
