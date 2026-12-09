const router = require('express').Router();
const { protect, allow } = require('../middleware/auth');
const assignments = require('../controllers/assignmentController');

router.get('/course/:courseId', protect, assignments.listByCourse);
router.post('/', protect, allow('teacher', 'admin'), assignments.create);
router.post('/:id/submit', protect, allow('student'), assignments.submit);
router.patch('/:id/grade/:submissionId', protect, allow('teacher', 'admin'), assignments.grade);

module.exports = router;
