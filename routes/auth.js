const router = require('express').Router();
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const passport = require('passport');

// Регистрация
router.get('/register', (req, res) => {
  res.render('auth/register', { title: 'Регистрация' });
});

router.post('/register', async (req, res) => {
  try {
    const { username, email, password, confirmPassword } = req.body;
    
    if (password !== confirmPassword) {
      req.flash('error', 'Пароли не совпадают');
      return res.redirect('/auth/register');
    }
    
    const existing = await User.findOne({ $or: [{ username }, { email }] });
    if (existing) {
      req.flash('error', 'Имя пользователя или почта уже заняты');
      return res.redirect('/auth/register');
    }
    
    const hash = await bcrypt.hash(password, 10);
    const newUser = new User({
      username,
      email,
      password: hash,
      roles: [],
      status: 'pending' // ждёт одобрения администратором
    });
    
    await newUser.save();
    
    // Уведомление администраторов
    const Notification = require('../models/Notification');
    const admins = await User.find({ roles: 'sysadmin' });
    for (const admin of admins) {
      await Notification.create({
        user: admin._id,
        title: 'Новая регистрация',
        content: `Пользователь ${username} ожидает одобрения`,
        link: `/admin/users/${newUser._id}`,
        icon: '📝',
        priority: 'warning'
      });
    }
    
    req.flash('success', 'Регистрация отправлена! Администратор рассмотрит вашу заявку.');
    res.redirect('/auth/pending');
  } catch (err) {
    req.flash('error', 'Ошибка при регистрации: ' + err.message);
    res.redirect('/auth/register');
  }
});

// Страница ожидания
router.get('/pending', (req, res) => {
  res.render('auth/pending', { title: 'Ожидание одобрения' });
});

// Вход
router.get('/login', (req, res) => {
  res.render('auth/login', { title: 'Вход в систему' });
});

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const user = await User.findOne({ username });
    
    if (!user) {
      req.flash('error', 'Неверное имя пользователя');
      return res.redirect('/auth/login');
    }
    
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      req.flash('error', 'Неверный пароль');
      return res.redirect('/auth/login');
    }
    
    if (user.status === 'banned' || user.status === 'suspended') {
      req.flash('error', 'Ваш аккаунт заблокирован');
      return res.redirect('/auth/login');
    }
    
    req.login(user, (err) => {
      if (err) {
        req.flash('error', 'Ошибка входа: ' + err.message);
        return res.redirect('/auth/login');
      }
      if (user.status === 'pending') {
        return res.redirect('/auth/pending');
      }
      user.lastLogin = new Date();
      user.save().catch(() => {});
      req.flash('success', `Добро пожаловать, ${user.username}!`);
      res.redirect('/dashboard');
    });
  } catch (err) {
    req.flash('error', 'Ошибка: ' + err.message);
    res.redirect('/auth/login');
  }
});

// Выход
router.get('/logout', (req, res) => {
  req.logout(() => {
    res.redirect('/auth/login');
  });
});

module.exports = router;
