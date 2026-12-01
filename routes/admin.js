const router = require('express').Router();
const User = require('../models/User');
const { ROLES } = require('../models/User');
const auth = require('../middleware/auth');

// Админ имеет уровень <= 4 (sysadmin, main_admin, senior_admin, admin, governor)
router.use(auth.requireActive);

// Главная админ-панель
router.get('/', auth.requireLevel(7), async (req, res) => {
  const pendingUsers = await User.find({ status: 'pending' });
  const allUsers = await User.find({}).sort({ createdAt: -1 });
  res.render('admin/index', {
    title: 'Админ-панель',
    pendingUsers: await User.find({ status: 'pending' }),
    users: await User.find().sort({ createdAt: -1 }).limit(50),
  });
});

// Модерация регистраций (одобрить)
router.post('/users/:id/approve', auth.requireLevel(7), async (req, res) => {
  const target = await User.findById(req.params.id);
  if (!target) { req.flash('error', 'Пользователь не найден'); return res.redirect('/admin'); }
  target.status = 'active';
  if (req.body.role && ROLES[req.body.role]) {
    target.roles = [req.body.role];
  }
  await target.save();
  req.flash('success', `Пользователь ${target.username} одобрен`);
  res.redirect('/admin');
});

// Отклонить регистрацию
router.post('/users/:id/reject', auth.requireLevel(7), async (req, res) => {
  await User.findByIdAndUpdate(req.params.id, { status: 'suspended' });
  req.flash('success', 'Регистрация отклонена');
  res.redirect('/admin');
});

// Выдача ролей
router.get('/users/:id/roles', auth.requireLevel(7), async (req, res) => {
  const target = await User.findById(req.params.id);
  if (!target) { req.flash('error', 'Пользователь не найден'); return res.redirect('/admin'); }
  // Показать только те роли, что можно выдать
  const grantable = Object.entries(ROLES).filter(([key, val]) =>
    auth.canGrantRole(req.user, key) && key !== 'pending'
  );
  res.render('admin/roles', {
    title: `Роли: ${target.username}`,
    target,
    grantable: Object.fromEntries(grantable),
  });
});

// Сохранение ролей пользователя
router.post('/users/:id/roles', auth.requireLevel(7), async (req, res) => {
  try {
    const target = await User.findById(req.params.id);
    if (!target) { req.flash('error', 'Пользователь не найден'); return res.redirect('/admin'); }

    let newRoles = [];
    if (Array.isArray(req.body.roles)) {
      newRoles = req.body.roles.filter(r => ROLES[r] && r !== 'pending' && auth.canGrantRole(req.user, r));
    } else if (req.body.roles) {
      const single = [req.body.roles];
      newRoles = single.filter(r => ROLES[r] && r !== 'pending' && auth.canGrantRole(req.user, r));
    }

    // Сис-админ может выдать любую роль
    if (req.user.roles.includes('sysadmin')) {
      if (Array.isArray(req.body.roles)) newRoles = req.body.roles.filter(r => ROLES[r]);
    }

    target.roles = [...new Set(newRoles)];
    await target.save();

    const Notification = require('../models/Notification');
    await Notification.create({
      user: target._id,
      title: 'Обновлены роли',
      content: `Вам выданы роли: ${target.getRoleNames().join(', ') || 'все сняты'}`,
      icon: '👑',
      priority: 'info'
    });

    req.flash('success', `Роли пользователя ${target.username} обновлены`);
    res.redirect('/admin');
  } catch (err) {
    req.flash('error', 'Ошибка: ' + err.message);
    res.redirect('/admin');
  }
});

// Закрепление за министерством
router.post('/users/:id/department', auth.requireLevel(7), async (req, res) => {
  await User.findByIdAndUpdate(req.params.id, { department: req.body.department || null });
  req.flash('success', 'Министерство обновлено');
  res.redirect('/admin');
});

// Блокировка / разблокировка
router.post('/users/:id/status', auth.requireLevel(7), async (req, res) => {
  const status = req.body.status;
  if (!['active', 'suspended', 'banned'].includes(status)) {
    return res.redirect('/admin');
  }
  const target = await User.findById(req.params.id);
  if (target.roles.includes('sysadmin') && !req.user.roles.includes('sysadmin')) {
    req.flash('error', 'Нельзя блокировать системного администратора');
    return res.redirect('/admin');
  }
  target.status = status;
  await target.save();
  req.flash('success', `Статус пользователя изменён на ${status}`);
  res.redirect('/admin');
});

// Создание новостей из админки
router.get('/news/create', auth.requireLevel(9), (req, res) => {
  const News = require('../models/News');
  res.render('admin/news_form', { title: 'Новая новость' });
});

// Настройки сайта
router.get('/settings', auth.requireRole('sysadmin'), async (req, res) => {
  // Настройки хранятся в коллекции SiteSettings — упрощённо покажем форму
  res.render('admin/settings', { title: 'Настройки сайта' });
});

module.exports = router;
