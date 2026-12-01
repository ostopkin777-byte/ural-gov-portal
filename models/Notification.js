const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  title: { type: String, required: true },
  content: { type: String, required: true },
  link: { type: String, default: '' },
  icon: { type: String, default: '🔔' },
  read: { type: Boolean, default: false },
  priority: { type: String, enum: ['info', 'warning', 'urgent'], default: 'info' },
  createdAt: { type: Date, default: Date.now }
});

// Индекс для быстрого поиска непрочитанных уведомлений пользователя
notificationSchema.index({ user: 1, read: 1 });

module.exports = mongoose.model('Notification', notificationSchema);
