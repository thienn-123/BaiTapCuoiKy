const mongoose = require('mongoose');
const submissionSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  text: { type: String, default: '' }, fileUrl: { type: String, default: '' },
  grade: { type: Number, min: 0, max: 100, default: null }, feedback: { type: String, default: '' }, submittedAt: { type: Date, default: Date.now }
});
const assignmentSchema = new mongoose.Schema({
  title: { type: String, required: true }, description: { type: String, default: '' },
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  dueDate: { type: Date }, maxScore: { type: Number, default: 100 }, submissions: [submissionSchema]
}, { timestamps: true });
module.exports = mongoose.model('Assignment', assignmentSchema);
