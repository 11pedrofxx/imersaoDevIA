const express = require('express');
const PersonalController = require('../controllers/personalController');
const { verifyToken, requirePersonal, requireStudent } = require('../middleware/authMiddleware');

const router = express.Router();

/**
 * GET /api/personals/my-code
 * Código atual e histórico (Personal)
 */
router.get('/my-code', verifyToken, requirePersonal, PersonalController.getMyCode);

/**
 * POST /api/personals/generate-code
 * Gerar novo código; alunos vinculados permanecem vinculados (Personal)
 */
router.post('/generate-code', verifyToken, requirePersonal, PersonalController.generateNewCode);

/**
 * GET /api/personals/my-students
 * Alunos vinculados (Personal)
 */
router.get('/my-students', verifyToken, requirePersonal, PersonalController.getMyStudents);

/**
 * DELETE /api/personals/remove-student/:studentId
 * Personal remove um aluno
 */
router.delete('/remove-student/:studentId', verifyToken, requirePersonal, PersonalController.removeStudent);

/**
 * GET /api/personals/lookup/:code
 * Dados do personal pelo código ativo (Aluno)
 */
router.get('/lookup/:code', verifyToken, requireStudent, PersonalController.lookupByCode);

/**
 * POST /api/personals/link-student
 * Aluno vincula-se com o código do personal
 */
router.post('/link-student', verifyToken, requireStudent, PersonalController.linkStudent);

/**
 * POST /api/personals/unlink-student/:personalId
 * Aluno desvincula-se de um personal
 */
router.post('/unlink-student/:personalId', verifyToken, requireStudent, PersonalController.unlinkStudent);

module.exports = router;
