const express = require('express');
const { protect, admin } = require('../middleware/auth');
const adminController = require('../controllers/adminController');
const battleController = require('../controllers/battleController');
const teacherController = require('../controllers/teacherController');
const applicationController = require('../controllers/applicationController');
const groupController = require('../controllers/groupController');
const paymentController = require('../controllers/paymentController');

const router = express.Router();

router.use(protect, admin);

router.get('/dashboard-stats', adminController.dashboardStats);

// O'quvchilar (ro'yxat va coin berish teacherController orqali, admin uchun limitsiz)
router.get('/students', teacherController.getStudents);
router.post('/students/:id/coins', teacherController.giveCoins);
router.put('/users/:id/block', adminController.blockUser);
router.put('/users/:id/role', adminController.changeRole);
router.get('/grants', teacherController.getGrants);

// Arizalar (ro'yxatdan o'tganlar)
router.get('/applications', applicationController.list);
router.post('/applications/:id/approve', applicationController.approve);
router.post('/applications/:id/reject', applicationController.reject);

// Guruhlar
router.get('/groups', groupController.list);
router.post('/groups', groupController.create);
router.get('/groups/:id', groupController.get);
router.put('/groups/:id', groupController.update);
router.delete('/groups/:id', groupController.remove);
router.post('/groups/:id/students', groupController.addStudent);
router.delete('/groups/:id/students/:studentId', groupController.removeStudent);
router.get('/groups/:id/attendance', groupController.getAttendance);
router.get('/attendance-overview', groupController.attendanceOverview);

// To'lovlar
router.get('/payments', paymentController.adminList);
router.get('/payments/debtors', paymentController.adminDebtors);
router.post('/payments', paymentController.adminCreate);
// Shaxsiy oylik to'lov (har o'quvchiga alohida summa va sana)
router.get('/billing', paymentController.adminBilling);
router.put('/billing/:userId', paymentController.adminSetBilling);

// Ustozlar
router.get('/teachers', adminController.getTeachers);
router.post('/teachers', adminController.createTeacher);
router.put('/teachers/:id', adminController.updateTeacher);
router.delete('/teachers/:id', adminController.removeTeacher);

// Do'kon
router.get('/products', adminController.getProducts);
router.post('/products', adminController.createProduct);
router.put('/products/:id', adminController.updateProduct);
router.patch('/products/:id/stock', adminController.adjustStock);
router.delete('/products/:id', adminController.deleteProduct);

// Buyurtmalar (o'quvchi sotib olganda shu yerga keladi)
router.get('/orders', adminController.getOrders);
router.post('/orders/:id/approve', adminController.approveOrder);
router.post('/orders/:id/reject', adminController.rejectOrder);

// Battle
router.get('/battle-questions', battleController.listQuestions);
router.post('/battle-questions', battleController.createQuestion);
router.put('/battle-questions/:id', battleController.updateQuestion);
router.delete('/battle-questions/:id', battleController.deleteQuestion);
router.get('/battles', battleController.listBattles);

module.exports = router;
