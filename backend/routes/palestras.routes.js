const express = require('express');
const palestrasController = require('../controllers/palestras.controller');
const autenticar = require('../middlewares/auth.middleware');
const somenteAdmin = require('../middlewares/admin.middleware');

const router = express.Router();

router.get('/', palestrasController.listar);
router.get('/:id', palestrasController.buscarPorId);
router.post('/', autenticar, somenteAdmin, palestrasController.criar);
router.put('/:id', autenticar, somenteAdmin, palestrasController.atualizar);
router.delete('/:id', autenticar, somenteAdmin, palestrasController.remover);

module.exports = router;
