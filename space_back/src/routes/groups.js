const express = require('express');
const { protect } = require('../middleware/auth');
const groupController = require('../controllers/groupController');

const router = express.Router();

router.use(protect);
router.get('/my', groupController.myGroups);
router.get('/:id/attendance/my', groupController.myAttendance);

module.exports = router;
