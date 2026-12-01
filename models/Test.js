const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  text: { type: String, required: true },
  options: [{ type: String, required: true }],
  correctAnswerIndex: { type: Number, required: true },
  createdAt: { type: Date, default: Date.now }
});

const testTemplateSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  passingScore: { type: Number, default: 70 }, // минимальный балл в %
  timeLimitMinutes: { type: Number, default: 30 },
  questions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Question' }],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdByName: { type: String },
  isMandatory: { type: Boolean, default: false }, // обязательно для должностей
  forRoles: [{ type: String }], // к каким ролям применяется
  department: { type: String, default: null },
  createdAt: { type: Date, default: Date.now }
});

const userTestAttemptSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  userName: { type: String },
  test: { type: mongoose.Schema.Types.ObjectId, ref: 'TestTemplate' },
  testName: { type: String },
  answers: [{
    question: { type: mongoose.Schema.Types.ObjectId, ref: 'Question' },
    selectedOption: { type: Number },
    isCorrect: { type: Boolean }
  }],
  scorePercent: { type: Number },
  passed: { type: Boolean },
  startedAt: { type: Date, default: Date.now },
  submittedAt: { type: Date }
});

module.exports.TestTemplate = mongoose.model('TestTemplate', testTemplateSchema);
module.exports.UserTestAttempt = mongoose.model('UserTestAttempt', userTestAttemptSchema);
module.exports.Question = mongoose.model('Question', questionSchema);
