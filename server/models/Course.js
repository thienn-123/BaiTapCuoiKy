const mongoose = require('mongoose');
const lessonSchema = new mongoose.Schema({
  title: { type: String, required: true }, type: { type: String, enum: ['reading', 'video', 'file'], default: 'reading' },
  url: { type: String, default: '' }, content: { type: String, default: '' }, duration: { type: String, default: '' }
}, { timestamps: true });
const courseSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true }, category: { type: String, default: 'Khác' },
  description: { type: String, default: '' }, instructor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  thumbnail: { type: String, default: '' }, level: { type: String, default: 'Cơ bản' },
  status: { type: String, enum: ['open', 'closed'], default: 'open' },
  lessons: [lessonSchema], students: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
}, { timestamps: true });
module.exports = mongoose.model('Course', courseSchema);
