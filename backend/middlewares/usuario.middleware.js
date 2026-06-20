function somenteUsuario(req, res, next) {
  if (!req.usuario || req.usuario.perfil !== 'usuario') {
    return res.status(403).json({ message: 'Acesso permitido apenas para usuários participantes.' });
  }

  return next();
}

module.exports = somenteUsuario;
