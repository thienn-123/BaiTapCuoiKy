const router = require('express').Router();
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Assignment = require('../models/Assignment');
const { protect, allow } = require('../middleware/auth');
router.get('/', async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.category) filter.category = req.query.category;
    if (req.query.search) filter.title = { $regex: String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    if (req.query.mine === 'true' && req.user) filter.instructor = req.user._id;
    const courses = await Course.find(filter).populate('instructor', 'name avatar').populate('students', 'name').sort('-createdAt');
    res.json({ courses });
  } catch (err) { next(err); }
});
router.get('/:id', async (req, res, next) => {
  try { const course = await Course.findById(req.params.id).populate('instructor', 'name avatar').populate('students', 'name'); if (!course) return res.status(404).json({ message: 'Không tìm thấy khóa học.' }); res.json({ course }); }
  catch (err) { next(err); }
});
router.post('/', protect, allow('teacher', 'admin'), async (req, res, next) => {
  try { const { title, category, description, thumbnail, level, status, lessons } = req.body; const course = await Course.create({ title, category, description, thumbnail, level, status, lessons, instructor: req.user._id }); res.status(201).json({ course }); }
  catch (err) { next(err); }
});
router.patch('/:id', protect, allow('teacher', 'admin'), async (req, res, next) => {
  try { const course = await Course.findById(req.params.id); if (!course) return res.status(404).json({ message: 'Không tìm thấy khóa học.' }); if (req.user.role !== 'admin' && !course.instructor.equals(req.user._id)) return res.status(403).json({ message: 'Bạn không quản lý khóa học này.' }); for (const key of ['title', 'category', 'description', 'thumbnail', 'level', 'status', 'lessons']) if (req.body[key] !== undefined) course[key] = req.body[key]; await course.save(); res.json({ course }); }
  catch (err) { next(err); }
});
router.delete('/:id', protect, allow('teacher', 'admin'), async (req, res, next) => {
  try { const course = await Course.findById(req.params.id); if (!course) return res.status(404).json({ message: 'Không tìm thấy khóa học.' }); if (req.user.role !== 'admin' && !course.instructor.equals(req.user._id)) return res.status(403).json({ message: 'Bạn không quản lý khóa học này.' }); await Promise.all([course.deleteOne(), Enrollment.deleteMany({ course: course._id }), Assignment.deleteMany({ course: course._id })]); res.json({ message: 'Đã xóa khóa học.' }); }
  catch (err) { next(err); }
});
router.post('/:id/enroll', protect, allow('student'), async (req, res, next) => {
  try { const course = await Course.findById(req.params.id); if (!course || course.status !== 'open') return res.status(404).json({ message: 'Khóa học hiện không mở đăng ký.' }); await Enrollment.create({ student: req.user._id, course: course._id }); course.students.addToSet(req.user._id); await course.save(); res.status(201).json({ message: 'Đăng ký khóa học thành công.' }); }
  catch (err) { if (err.code === 11000) return res.status(409).json({ message: 'Bạn đã đăng ký khóa học này.' }); next(err); }
});
router.get('/:id/enrollments', protect, allow('teacher', 'admin'), async (req, res, next) => {
  try { const course = await Course.findById(req.params.id); if (!course) return res.status(404).json({ message: 'Không tìm thấy khóa học.' }); if (req.user.role !== 'admin' && !course.instructor.equals(req.user._id)) return res.status(403).json({ message: 'Bạn không quản lý khóa học này.' }); const enrollments = await Enrollment.find({ course: course._id }).populate('student', 'name email avatar'); res.json({ enrollments }); }
  catch (err) { next(err); }
});
router.patch('/:id/progress', protect, allow('student'), async (req, res, next) => {
  try { const enrollment = await Enrollment.findOne({ course: req.params.id, student: req.user._id }); if (!enrollment) return res.status(404).json({ message: 'Bạn chưa đăng ký khóa học này.' }); const lessonId = req.body.lessonId; const course = await Course.findById(req.params.id).select('lessons'); if (!lessonId || !course?.lessons.id(lessonId)) return res.status(400).json({ message: 'Bài học không hợp lệ.' }); if (!enrollment.completedLessons.some((id) => id.equals(lessonId))) enrollment.completedLessons.push(lessonId); await enrollment.save(); res.json({ enrollment }); }
  catch (err) { next(err); }
});
router.get('/:id/progress', protect, allow('student'), async (req, res, next) => {
  try { const enrollment = await Enrollment.findOne({ course: req.params.id, student: req.user._id }); if (!enrollment) return res.status(404).json({ message: 'Bạn chưa đăng ký khóa học này.' }); res.json({ completedLessons: enrollment.completedLessons }); }
  catch (err) { next(err); }
});
module.exports = require('./courseRoutes');
