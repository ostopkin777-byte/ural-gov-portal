const router = require('express').Router();
const User = require('../models/User');
const Notification = require('../models/Notification');
const News = require('../models/News');
const Report = require('../models/Report');
const auth = require('../middleware/auth');

// Все маршруты дашборда требуют авторизации
router.use(auth.requireActive);

// Главная страница личного кабинета
router.get('/', async (req, res) => {
  try {
    const user = await User.findById(req.user._id).exec();
    const news = await News.find().sort({ pinned: -1, createdAt: -1 }).limit(5);
    const unreadNotifs = await Notification.find({ user: req.user._id, read: false })
      .sort({ createdAt: -1 }).limit(5);
    const allNotifs = await Notification.find({ user: req.user._id })
      .sort({ createdAt: -1 }).limit(20);
    const reports = await Report.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(5);
    const totalReports = await Report.countDocuments({ user: req.user._id });

    res.render('dashboard/index', {
      title: 'Личный кабинет', user, news, unreadNotifs, allNotifs, reports, totalReports,
      bg: '/images/04_plany.jpg',
    });
  } catch (err) {
    req.flash('error', 'Ошибка при загрузке кабинета: ' + err.message);
    res.redirect('/auth/login');
  }
});

// Профиль
router.get('/profile', async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    res.render('dashboard/profile', { title: 'Профиль', user });
  } catch (err) {
    req.flash('error', 'Ошибка: ' + err.message);
    res.redirect('/dashboard');
  }
});

// Обновление профиля
router.post('/profile', async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user._id, { department: req.body.department || null });
    req.flash('success', 'Профиль обновлён');
    res.redirect('/dashboard/profile');
  } catch (err) {
    req.flash('error', 'Ошибка: ' + err.message);
    res.redirect('/dashboard/profile');
  }
});

// Подразделение
router.get('/department', async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const reports = await Report.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(10);
    res.render('dashboard/department', { title: 'Документы', user, reports });
  } catch (err) {
    req.flash('error', 'Ошибка: ' + err.message);
    res.redirect('/dashboard');
  }
});

module.exports = router;
