const jwt = require('jsonwebtoken');
const User = require('../models/User');
exports.protect = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.startsWith('Bearer ') && req.headers.authorization.slice(7);
    if (!token) return res.status(401).json({ message: 'Vui lòng đăng nhập.' });
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (!user || user.isBlocked) return res.status(401).json({ message: 'Tài khoản không khả dụng.' });
    req.user = user; next();
  } catch (_err) { res.status(401).json({ message: 'Phiên đăng nhập không hợp lệ.' }); }
};
exports.allow = (...roles) => (req, res, next) => roles.includes(req.user.role) ? next() : res.status(403).json({ message: 'Bạn không có quyền thực hiện thao tác này.' });
