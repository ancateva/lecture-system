const express = require('express');
const usuariosController = require('../controllers/usuarios.controller');
const autenticar = require('../middlewares/auth.middleware');
const somenteAdmin = require('../middlewares/admin.middleware');

const router = express.Router();

router.get('/', autenticar, somenteAdmin, usuariosController.listar);

module.exports = router;
