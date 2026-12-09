const router = require('express').Router();
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { protect, allow } = require('../middleware/auth');
const directory = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(directory, { recursive: true });
router.post('/', protect, allow('student', 'teacher', 'admin'), (req, res, next) => {
  try {
    const { name, data, type } = req.body;
    const extension = path.extname(name || '').toLowerCase();
    if (!data || !/^data:[\w.+-]+\/[\w.+-]+;base64,/.test(data)) return res.status(400).json({ message: 'Tệp tải lên không hợp lệ.' });
    if (!/\.(pdf|doc|docx|ppt|pptx|txt|mp4|webm|png|jpe?g)$/i.test(extension)) return res.status(400).json({ message: 'Định dạng không hỗ trợ.' });
    const buffer = Buffer.from(data.split(',')[1], 'base64');
    if (buffer.length > 20 * 1024 * 1024) return res.status(413).json({ message: 'Tệp vượt quá giới hạn 20 MB.' });
    const filename = `${Date.now()}-${crypto.randomBytes(5).toString('hex')}${extension}`;
    fs.writeFile(path.join(directory, filename), buffer, (err) => {
      if (err) return next(err);
      res.status(201).json({ file: { name, url: `/uploads/${filename}`, size: buffer.length, type } });
    });
  } catch (err) { next(err); }
});
module.exports = router;
