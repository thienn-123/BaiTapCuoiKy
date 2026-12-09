const Assignment = require('../models/Assignment');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');

const fail = (res, status, message) => res.status(status).json({ message });

exports.listByCourse = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.courseId);
    if (!course) return fail(res, 404, 'Không tìm thấy khóa học.');
    const allowed = req.user.role === 'admin' || course.instructor.equals(req.user._id) || await Enrollment.exists({ course: course._id, student: req.user._id });
    if (!allowed) return fail(res, 403, 'Hãy đăng ký khóa học để xem bài tập.');
    const assignments = await Assignment.find({ course: course._id }).lean();
    res.json({ assignments: assignments.map((assignment) => ({ ...assignment, submissions: req.user.role === 'student' ? assignment.submissions.filter((submission) => String(submission.student) === String(req.user._id)) : assignment.submissions })) });
  } catch (err) { next(err); }
};

exports.create = async (req, res, next) => {
  try {
    const { title, description, course: courseId, dueDate, maxScore } = req.body;
    const course = await Course.findById(courseId);
    if (!course) return fail(res, 404, 'Không tìm thấy khóa học.');
    if (req.user.role !== 'admin' && !course.instructor.equals(req.user._id)) return fail(res, 403, 'Bạn không quản lý khóa học này.');
    const assignment = await Assignment.create({ title, description, course: courseId, dueDate, maxScore });
    res.status(201).json({ assignment });
  } catch (err) { next(err); }
};

exports.submit = async (req, res, next) => {
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) return fail(res, 404, 'Không tìm thấy bài tập.');
    if (!await Enrollment.exists({ course: assignment.course, student: req.user._id })) return fail(res, 403, 'Hãy đăng ký khóa học trước khi nộp bài.');
    const submission = assignment.submissions.find((item) => item.student.equals(req.user._id));
    if (submission) { submission.text = req.body.text || ''; submission.fileUrl = req.body.fileUrl || ''; submission.submittedAt = new Date(); }
    else assignment.submissions.push({ student: req.user._id, text: req.body.text || '', fileUrl: req.body.fileUrl || '' });
    await assignment.save();
    res.json({ assignment });
  } catch (err) { next(err); }
};

exports.grade = async (req, res, next) => {
  try {
    const assignment = await Assignment.findById(req.params.id).populate('course');
    if (!assignment) return fail(res, 404, 'Không tìm thấy bài tập.');
    if (req.user.role !== 'admin' && !assignment.course.instructor.equals(req.user._id)) return fail(res, 403, 'Bạn không quản lý khóa học này.');
    const submission = assignment.submissions.id(req.params.submissionId);
    if (!submission) return fail(res, 404, 'Không tìm thấy bài nộp.');
    const grade = Number(req.body.grade);
    if (!Number.isFinite(grade) || grade < 0 || grade > assignment.maxScore) return fail(res, 400, `Điểm phải nằm trong khoảng 0–${assignment.maxScore}.`);
    submission.grade = grade;
    submission.feedback = typeof req.body.feedback === 'string' ? req.body.feedback : '';
    await assignment.save();
    res.json({ assignment });
  } catch (err) { next(err); }
};
