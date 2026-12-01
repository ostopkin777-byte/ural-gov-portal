const mongoose = require('mongoose');

const voteSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  options: [{
    text: { type: String, required: true },
    votes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
  }],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdByName: { type: String },
  status: { type: String, enum: ['active', 'closed'], default: 'active' },
  eligibleRoles: [{ type: String }], // кто может голосовать (пусто = все)
  resultsVisibleTo: { type: String, enum: ['all', 'admin+', 'creator'], default: 'all' },
  allowMultipleVotes: { type: Boolean, default: false },
  deadline: { type: Date },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Vote', voteSchema);
