const express = require('express');
const ReportController = require('../controllers/reportController');
const { verifyToken, requirePersonal, requireStudent } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(verifyToken);

// Aluno: os próprios dados
router.get('/student/summary', requireStudent, ReportController.studentSummary);
router.get('/student/exercises', requireStudent, ReportController.studentExercises);
router.get('/student/exercises/:exerciseId', requireStudent, ReportController.studentExerciseProgress);

// Personal: visão geral e detalhe dos alunos vinculados (só treinos do próprio personal)
router.get('/personal/overview', requirePersonal, ReportController.personalOverview);
router.get('/personal/students/:studentId/summary', requirePersonal, ReportController.personalStudentSummary);
router.get('/personal/students/:studentId/exercises', requirePersonal, ReportController.personalStudentExercises);
router.get('/personal/students/:studentId/exercises/:exerciseId', requirePersonal, ReportController.personalStudentExerciseProgress);

module.exports = router;
