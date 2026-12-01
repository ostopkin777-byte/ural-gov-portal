const router = require('express').Router();
const User = require('../models/User');
const News = require('../models/News');
const Report = require('../models/Report');
const Notification = require('../models/Notification');
const auth = require('../middleware/auth');

router.use(auth.requireActive);

router.get('/', async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const news = await News.find({}, {}, { sort: { pinned: -1, createdAt: -1 }, limit: 5 });
    const unreadNotifs = await Notification.find({ user: req.user.id, read: false }, {}, { sort: { createdAt: -1 }, limit: 5 });
    const allNotifs = await Notification.find({ user: req.user.id }, {}, { sort: { createdAt: -1 }, limit: 20 });
    const reports = await Report.find({ user: req.user.id }, {}, { sort: { createdAt: -1 }, limit: 5 });
    const totalReports = await Report.countDocuments({ user: req.user.id });
    res.render('dashboard/index', { title: 'Личный кабинет', user, news, unreadNotifs, allNotifs, reports, totalReports, bg: '/images/04_plany.jpg' });
  } catch (err) {
    req.flash('error', 'Ошибка: ' + err.message);
    res.redirect('/auth/login');
  }
});

router.get('/profile', async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    res.render('dashboard/profile', { title: 'Профиль', user });
  } catch (err) {
    req.flash('error', 'Ошибка: ' + err.message);
    res.redirect('/dashboard');
  }
});

router.post('/profile', async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user.id, { department: req.body.department || null });
    req.flash('success', 'Профиль обновлён');
    res.redirect('/dashboard/profile');
  } catch (err) {
    req.flash('error', 'Ошибка: ' + err.message);
    res.redirect('/dashboard/profile');
  }
});

router.get('/department', async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const reports = await Report.find({ user: req.user.id }, {}, { sort: { createdAt: -1 }, limit: 10 });
    res.render('dashboard/department', { title: 'Документы', user, reports });
  } catch (err) {
    req.flash('error', 'Ошибка: ' + err.message);
    res.redirect('/dashboard');
  }
});

module.exports = router;
