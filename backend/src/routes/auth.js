const express = require('express');
const AuthController = require('../controllers/authController');
const { verifyToken } = require('../middleware/authMiddleware');
const { createAuthLimiters } = require('../middleware/rateLimiter');

const router = express.Router();
const limiters = createAuthLimiters();

/**
 * POST /api/auth/register/personal
 * Registrar novo Personal Trainer
 */
router.post('/register/personal', limiters.register, AuthController.registerPersonal);

/**
 * POST /api/auth/register/student
 * Registrar novo Aluno
 */
router.post('/register/student', limiters.register, AuthController.registerStudent);

/**
 * POST /api/auth/login
 * Login de usuário
 */
router.post('/login', limiters.loginByIp, limiters.loginByEmail, AuthController.login);

/**
 * POST /api/auth/refresh
 * Renovar Access Token
 */
router.post('/refresh', AuthController.refresh);

/**
 * POST /api/auth/logout
 * Logout (remover token no frontend)
 */
router.post('/logout', verifyToken, AuthController.logout);

/**
 * POST /api/auth/change-password
 * Mudar senha (autenticado)
 */
router.post('/change-password', verifyToken, AuthController.changePassword);

/**
 * POST /api/auth/forgot-password
 * Solicitar reset de senha
 */
router.post('/forgot-password', limiters.forgot, AuthController.forgotPassword);

/**
 * POST /api/auth/reset-password
 * Resetar senha com token
 */
router.post('/reset-password', limiters.reset, AuthController.resetPassword);

module.exports = router;
