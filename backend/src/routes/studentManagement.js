const express = require('express');
const Controller = require('../controllers/studentManagementController');
const { verifyToken, requirePersonal } = require('../middleware/authMiddleware');
const { createImportLimiter } = require('../middleware/rateLimiter');

const router = express.Router();
const importLimiter = createImportLimiter();

router.use(verifyToken, requirePersonal);

// Importação em lote (CSV): com dry_run só confere o arquivo
router.post('/import', importLimiter, Controller.importStudents);

router.get('/:studentId', Controller.detail);
router.get('/:studentId/history', Controller.history);
router.get('/:studentId/workouts', Controller.listWorkouts);
router.put('/:studentId/workouts', Controller.assignWorkouts);
router.get('/:studentId/notes', Controller.listNotes);
router.post('/:studentId/notes', Controller.addNote);
router.put('/:studentId/notes/:noteId', Controller.updateNote);
router.delete('/:studentId/notes/:noteId', Controller.removeNote);

module.exports = router;
