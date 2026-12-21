const express = require('express');
const UserController = require('../controllers/userController');
const { verifyToken } = require('../middleware/authMiddleware');

const router = express.Router();

/**
 * GET /api/users/profile
 * Perfil do usuário autenticado (aluno ou personal)
 */
router.get('/profile', verifyToken, UserController.getProfile);

/**
 * PUT /api/users/profile
 * Atualiza nome e dados do perfil
 */
router.put('/profile', verifyToken, UserController.updateProfile);

/**
 * POST /api/users/change-password
 * Troca a senha (exige a senha atual)
 */
router.post('/change-password', verifyToken, UserController.changePassword);

module.exports = router;
