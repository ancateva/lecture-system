const express = require('express');
const inscricoesController = require('../controllers/inscricoes.controller');
const autenticar = require('../middlewares/auth.middleware');
const somenteAdmin = require('../middlewares/admin.middleware');
const somenteUsuario = require('../middlewares/usuario.middleware');

const router = express.Router();

router.post('/', autenticar, somenteUsuario, inscricoesController.criar);
router.get('/minhas', autenticar, somenteUsuario, inscricoesController.minhas);
router.post('/:palestraId/certificado', autenticar, somenteUsuario, inscricoesController.emitirCertificado);
router.get('/palestra/:palestraId', autenticar, somenteAdmin, inscricoesController.listarPorPalestra);
router.delete('/:palestraId', autenticar, somenteUsuario, inscricoesController.cancelar);

module.exports = router;
