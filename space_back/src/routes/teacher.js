const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const teacherController = require('../controllers/teacherController');
const groupController = require('../controllers/groupController');

const router = express.Router();

router.use(protect, authorize('teacher', 'admin'));

router.get('/students', teacherController.getStudents);
router.post('/students/:id/coins', teacherController.giveCoins);
router.get('/grants', teacherController.getGrants);

// Davomat
router.get('/groups', groupController.teacherGroups);
router.get('/groups/:id/attendance', groupController.getAttendance);
router.put('/groups/:id/attendance', groupController.markAttendance);

module.exports = router;
