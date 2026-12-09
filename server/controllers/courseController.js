const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Assignment = require('../models/Assignment');

const fail = (res, status, message) => res.status(status).json({ message });
const ownsCourse = (course, user) => user.role === 'admin' || course.instructor.equals(user._id);

exports.list = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.category) filter.category = req.query.category;
    if (req.query.search) filter.title = { $regex: String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    if (req.query.mine === 'true' && req.user) filter.instructor = req.user._id;
    const courses = await Course.find(filter).populate('instructor', 'name avatar').populate('students', 'name').sort('-createdAt');
    res.json({ courses });
  } catch (err) { next(err); }
};

exports.get = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id).populate('instructor', 'name avatar').populate('students', 'name');
    if (!course) return fail(res, 404, 'Không tìm thấy khóa học.');
    res.json({ course });
  } catch (err) { next(err); }
};

exports.create = async (req, res, next) => {
  try {
    const { title, category, description, thumbnail, level, status, lessons } = req.body;
    const course = await Course.create({ title, category, description, thumbnail, level, status, lessons, instructor: req.user._id });
    res.status(201).json({ course });
  } catch (err) { next(err); }
};

exports.update = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return fail(res, 404, 'Không tìm thấy khóa học.');
    if (!ownsCourse(course, req.user)) return fail(res, 403, 'Bạn không quản lý khóa học này.');
    for (const key of ['title', 'category', 'description', 'thumbnail', 'level', 'status', 'lessons']) if (req.body[key] !== undefined) course[key] = req.body[key];
    await course.save();
    res.json({ course });
  } catch (err) { next(err); }
};

exports.remove = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return fail(res, 404, 'Không tìm thấy khóa học.');
    if (!ownsCourse(course, req.user)) return fail(res, 403, 'Bạn không quản lý khóa học này.');
    await Promise.all([course.deleteOne(), Enrollment.deleteMany({ course: course._id }), Assignment.deleteMany({ course: course._id })]);
    res.json({ message: 'Đã xóa khóa học.' });
  } catch (err) { next(err); }
};

exports.enroll = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course || course.status !== 'open') return fail(res, 404, 'Khóa học hiện không mở đăng ký.');
    await Enrollment.create({ student: req.user._id, course: course._id });
    course.students.addToSet(req.user._id);
    await course.save();
    res.status(201).json({ message: 'Đăng ký khóa học thành công.' });
  } catch (err) { if (err.code === 11000) return fail(res, 409, 'Bạn đã đăng ký khóa học này.'); next(err); }
};

exports.enrollments = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return fail(res, 404, 'Không tìm thấy khóa học.');
    if (!ownsCourse(course, req.user)) return fail(res, 403, 'Bạn không quản lý khóa học này.');
    const enrollments = await Enrollment.find({ course: course._id }).populate('student', 'name email avatar');
    res.json({ enrollments });
  } catch (err) { next(err); }
};

exports.markProgress = async (req, res, next) => {
  try {
    const enrollment = await Enrollment.findOne({ course: req.params.id, student: req.user._id });
    if (!enrollment) return fail(res, 404, 'Bạn chưa đăng ký khóa học này.');
    const course = await Course.findById(req.params.id).select('lessons');
    const lessonId = req.body.lessonId;
    if (!lessonId || !course?.lessons.id(lessonId)) return fail(res, 400, 'Bài học không hợp lệ.');
    if (!enrollment.completedLessons.some((id) => id.equals(lessonId))) enrollment.completedLessons.push(lessonId);
    await enrollment.save();
    res.json({ enrollment });
  } catch (err) { next(err); }
};

exports.progress = async (req, res, next) => {
  try {
    const enrollment = await Enrollment.findOne({ course: req.params.id, student: req.user._id });
    if (!enrollment) return fail(res, 404, 'Bạn chưa đăng ký khóa học này.');
    res.json({ completedLessons: enrollment.completedLessons });
  } catch (err) { next(err); }
};
