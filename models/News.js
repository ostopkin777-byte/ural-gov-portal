const mongoose = require('mongoose');

const newsSchema = new mongoose.Schema({
  title: { type: String, required: true },
  content: { type: String, required: true },
  category: { type: String, enum: ['official', 'urgent', 'culture', 'ministry', 'general'], default: 'general' },
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  authorName: { type: String },
  image: { type: String, default: '' },
  pinned: { type: Boolean, default: false },
  views: { type: Number, default: 0 },
  department: { type: String, default: null }, // конкретное министерство
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('News', newsSchema);
