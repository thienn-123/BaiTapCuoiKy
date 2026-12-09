const User = require('../models/User');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Assignment = require('../models/Assignment');

const fail = (res, status, message) => res.status(status).json({ message });

exports.users = async (_req, res, next) => {
  try { res.json({ users: await User.find().select('-password').sort('-createdAt') }); }
  catch (err) { next(err); }
};

exports.setBlocked = async (req, res, next) => {
  try {
    if (typeof req.body.isBlocked !== 'boolean') return fail(res, 400, 'isBlocked phải là true hoặc false.');
    if (String(req.params.id) === String(req.user._id) && req.body.isBlocked) return fail(res, 400, 'Không thể tự khóa tài khoản quản trị.');
    const user = await User.findByIdAndUpdate(req.params.id, { isBlocked: req.body.isBlocked }, { new: true }).select('-password');
    if (!user) return fail(res, 404, 'Không tìm thấy người dùng.');
    res.json({ user });
  } catch (err) { next(err); }
};

exports.courses = async (_req, res, next) => {
  try { res.json({ courses: await Course.find().populate('instructor', 'name email').sort('-createdAt') }); }
  catch (err) { next(err); }
};

exports.deleteCourse = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return fail(res, 404, 'Không tìm thấy khóa học.');
    await Promise.all([course.deleteOne(), Enrollment.deleteMany({ course: course._id }), Assignment.deleteMany({ course: course._id })]);
    res.json({ message: 'Đã xóa khóa học.' });
  } catch (err) { next(err); }
};
