const express = require('express');
const lessonController = require('../controllers/lessonController');

const router = express.Router();

router.get('/', lessonController.getAllLessons);
router.post('/', lessonController.createLesson);
router.get('/:id', lessonController.getLesson);
router.put('/:id', lessonController.updateLesson);
router.delete('/:id', lessonController.deleteLesson);

module.exports = router;
