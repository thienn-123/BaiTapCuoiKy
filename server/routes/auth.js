const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const tokenFor = (user) => jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
const safeUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role, avatar: u.avatar });
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: 'Vui lòng điền đầy đủ thông tin.' });
    if (password.length < 8) return res.status(400).json({ message: 'Mật khẩu cần tối thiểu 8 ký tự.' });
    if (await User.exists({ email })) return res.status(409).json({ message: 'Email này đã được sử dụng.' });
    // Public signup can only create student or teacher accounts. Admins must be provisioned privately.
    const user = await User.create({ name, email, password: await bcrypt.hash(password, 12), role: ['teacher', 'student'].includes(role) ? role : 'student' });
    res.status(201).json({ token: tokenFor(user), user: safeUser(user) });
  } catch (err) { next(err); }
});
router.post('/login', async (req, res, next) => {
  try {
    const user = await User.findOne({ email: req.body.email }).select('+password');
    if (!user || !(await bcrypt.compare(req.body.password || '', user.password))) return res.status(401).json({ message: 'Email hoặc mật khẩu chưa chính xác.' });
    if (user.isBlocked) return res.status(403).json({ message: 'Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.' });
    res.json({ token: tokenFor(user), user: safeUser(user) });
  } catch (err) { next(err); }
});
router.get('/me', protect, (req, res) => res.json({ user: safeUser(req.user) }));
router.patch('/profile', protect, async (req, res, next) => {
  try {
    const updates = {};
    if (typeof req.body.name === 'string' && req.body.name.trim()) updates.name = req.body.name.trim();
    if (typeof req.body.email === 'string' && req.body.email.trim()) updates.email = req.body.email.trim().toLowerCase();
    if (!Object.keys(updates).length) return res.status(400).json({ message: 'Nhập họ tên hoặc email hợp lệ.' });
    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
    res.json({ user: safeUser(user) });
  } catch (err) { if (err.code === 11000) return res.status(409).json({ message: 'Email này đã được sử dụng.' }); next(err); }
});
module.exports = router;
