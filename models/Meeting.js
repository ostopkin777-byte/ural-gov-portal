const mongoose = require('mongoose');

const meetingSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  datetime: { type: Date, required: true },
  location: { type: String, default: 'Онлайн' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdByName: { type: String },
  attendees: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  invitedRoles: [{ type: String }], // кто приглашён
  status: { type: String, enum: ['scheduled', 'completed', 'cancelled'], default: 'scheduled' },
  protocol: { type: String, default: '' }, // итоги собрания
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Meeting', meetingSchema);
