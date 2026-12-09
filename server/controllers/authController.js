const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const tokenFor = (user) => jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
const safeUser = (user) => ({ id: user._id, name: user.name, email: user.email, role: user.role, avatar: user.avatar });
const fail = (res, status, message) => res.status(status).json({ message });

exports.register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) return fail(res, 400, 'Vui lòng điền đầy đủ thông tin.');
    if (password.length < 8) return fail(res, 400, 'Mật khẩu cần tối thiểu 8 ký tự.');
    const normalizedEmail = String(email).trim().toLowerCase();
    if (await User.exists({ email: normalizedEmail })) return fail(res, 409, 'Email này đã được sử dụng.');
    const user = await User.create({ name, email: normalizedEmail, password: await bcrypt.hash(password, 12), role: ['teacher', 'student'].includes(role) ? role : 'student' });
    res.status(201).json({ token: tokenFor(user), user: safeUser(user) });
  } catch (err) { if (err.code === 11000) return fail(res, 409, 'Email này đã được sử dụng.'); next(err); }
};

exports.login = async (req, res, next) => {
  try {
    const user = await User.findOne({ email: String(req.body.email || '').trim().toLowerCase() }).select('+password');
    if (!user || !(await bcrypt.compare(req.body.password || '', user.password))) return fail(res, 401, 'Email hoặc mật khẩu chưa chính xác.');
    if (user.isBlocked) return fail(res, 403, 'Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.');
    res.json({ token: tokenFor(user), user: safeUser(user) });
  } catch (err) { next(err); }
};

exports.me = (req, res) => res.json({ user: safeUser(req.user) });

exports.updateProfile = async (req, res, next) => {
  try {
    const updates = {};
    if (typeof req.body.name === 'string' && req.body.name.trim()) updates.name = req.body.name.trim();
    if (typeof req.body.email === 'string' && req.body.email.trim()) updates.email = req.body.email.trim().toLowerCase();
    if (!Object.keys(updates).length) return fail(res, 400, 'Nhập họ tên hoặc email hợp lệ.');
    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
    res.json({ user: safeUser(user) });
  } catch (err) { if (err.code === 11000) return fail(res, 409, 'Email này đã được sử dụng.'); next(err); }
};
