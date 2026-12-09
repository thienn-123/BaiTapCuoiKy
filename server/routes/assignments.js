const router = require('express').Router();
const Assignment = require('../models/Assignment');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const { protect, allow } = require('../middleware/auth');
router.get('/course/:courseId', protect, async (req, res, next) => {
  try { const course = await Course.findById(req.params.courseId); if (!course) return res.status(404).json({ message: 'Không tìm thấy khóa học.' }); const allowed = req.user.role === 'admin' || course.instructor.equals(req.user._id) || await Enrollment.exists({ course: course._id, student: req.user._id }); if (!allowed) return res.status(403).json({ message: 'Hãy đăng ký khóa học để xem bài tập.' }); const assignments = await Assignment.find({ course: course._id }).lean(); res.json({ assignments: assignments.map((a) => ({ ...a, submissions: req.user.role === 'student' ? a.submissions.filter((s) => String(s.student) === String(req.user._id)) : a.submissions })) }); }
  catch (err) { next(err); }
});
router.post('/', protect, allow('teacher', 'admin'), async (req, res, next) => {
  try { const { title, description, course: courseId, dueDate, maxScore } = req.body; const course = await Course.findById(courseId); if (!course) return res.status(404).json({ message: 'Không tìm thấy khóa học.' }); if (req.user.role !== 'admin' && !course.instructor.equals(req.user._id)) return res.status(403).json({ message: 'Bạn không quản lý khóa học này.' }); const assignment = await Assignment.create({ title, description, course: courseId, dueDate, maxScore }); res.status(201).json({ assignment }); }
  catch (err) { next(err); }
});
router.post('/:id/submit', protect, allow('student'), async (req, res, next) => {
  try { const assignment = await Assignment.findById(req.params.id); if (!assignment) return res.status(404).json({ message: 'Không tìm thấy bài tập.' }); if (!await Enrollment.exists({ course: assignment.course, student: req.user._id })) return res.status(403).json({ message: 'Hãy đăng ký khóa học trước khi nộp bài.' }); const old = assignment.submissions.find((s) => s.student.equals(req.user._id)); if (old) { old.text = req.body.text || ''; old.fileUrl = req.body.fileUrl || ''; old.submittedAt = new Date(); } else assignment.submissions.push({ student: req.user._id, text: req.body.text || '', fileUrl: req.body.fileUrl || '' }); await assignment.save(); res.json({ assignment }); }
  catch (err) { next(err); }
});
router.patch('/:id/grade/:submissionId', protect, allow('teacher', 'admin'), async (req, res, next) => {
  try { const assignment = await Assignment.findById(req.params.id).populate('course'); if (!assignment) return res.status(404).json({ message: 'Không tìm thấy bài tập.' }); if (req.user.role !== 'admin' && !assignment.course.instructor.equals(req.user._id)) return res.status(403).json({ message: 'Bạn không quản lý khóa học này.' }); const submission = assignment.submissions.id(req.params.submissionId); if (!submission) return res.status(404).json({ message: 'Không tìm thấy bài nộp.' }); submission.grade = req.body.grade; submission.feedback = req.body.feedback || ''; await assignment.save(); res.json({ assignment }); }
  catch (err) { next(err); }
});
module.exports = router;
