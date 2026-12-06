const express = require('express');
const testController = require('../controllers/testController');

const router = express.Router();

router.post('/', testController.createTest);
router.get('/', testController.getAllTests);
router.get('/:id', testController.getTest);
router.put('/:id', testController.updateTest);
router.delete('/:id', testController.deleteTest);
router.post('/:testId/questions', testController.createQuestion);
router.get('/:testId/questions', testController.getQuestions);
router.put('/:testId/questions/:questionId', testController.updateQuestion);
router.delete('/:testId/questions/:questionId', testController.deleteQuestion);

module.exports = router;
