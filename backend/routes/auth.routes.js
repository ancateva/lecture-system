const express = require('express');
const authController = require('../controllers/auth.controller');
const autenticar = require('../middlewares/auth.middleware');

const router = express.Router();

router.post('/cadastro', authController.cadastro);
router.post('/login', authController.login);
router.get('/me', autenticar, authController.me);

module.exports = router;
