const router = require('express').Router();
const { protect, allow } = require('../middleware/auth');
const admin = require('../controllers/adminController');

router.use(protect, allow('admin'));
router.get('/users', admin.users);
router.patch('/users/:id/block', admin.setBlocked);
router.get('/courses', admin.courses);
router.delete('/courses/:id', admin.deleteCourse);

module.exports = router;
