const express = require('express');
const { protect, admin } = require('../middleware/auth');
const courseController = require('../controllers/courseController');

const router = express.Router();

router.post('/', protect, courseController.createCourse);
router.get('/', courseController.getAllCourses);
router.get('/:id', courseController.getCourse);
router.put('/:id', protect, courseController.updateCourse);
router.delete('/:id', protect, courseController.deleteCourse);

module.exports = router;
