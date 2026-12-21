const express = require('express');
const StudentController = require('../controllers/studentController');
const { verifyToken, requireStudent } = require('../middleware/authMiddleware');

const router = express.Router();

/**
 * GET /api/students/my-personals
 * Personals aos quais o aluno está vinculado
 */
router.get('/my-personals', verifyToken, requireStudent, StudentController.getMyPersonals);

module.exports = router;
