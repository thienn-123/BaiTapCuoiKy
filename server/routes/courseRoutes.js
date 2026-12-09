const router = require('express').Router();
const { protect, allow } = require('../middleware/auth');
const courses = require('../controllers/courseController');

router.get('/', courses.list);
router.get('/:id', courses.get);
router.post('/', protect, allow('teacher', 'admin'), courses.create);
router.patch('/:id', protect, allow('teacher', 'admin'), courses.update);
router.delete('/:id', protect, allow('teacher', 'admin'), courses.remove);
router.post('/:id/enroll', protect, allow('student'), courses.enroll);
router.get('/:id/enrollments', protect, allow('teacher', 'admin'), courses.enrollments);
router.patch('/:id/progress', protect, allow('student'), courses.markProgress);
router.get('/:id/progress', protect, allow('student'), courses.progress);

module.exports = router;
