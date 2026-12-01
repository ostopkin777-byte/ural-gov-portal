const router = require('express').Router();
const passport = require('passport');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

// Страницы
router.get('/register', (req, res) => {
  res.render('auth/register', { title: 'Регистрация' });
});

// Регистрация
router.post('/register', async (req, res) => {
  try {
    const { username, email, password, confirmPassword } = req.body;

    if (password !== confirmPassword) {
      req.flash('error', 'Пароли не совпадают');
      return res.redirect('/auth/register');
    }

    const existing = await User.findOne({ username });
    if (existing) {
      req.flash('error', 'Имя пользователя уже занято');
      return res.redirect('/auth/register');
    }

    const hash = await bcrypt.hash(password, 10);
    await User.create({ username, email, password: hash, roles: [], status: 'pending' });

    req.flash('success', 'Регистрация отправлена! Администратор рассмотрит вашу заявку.');
    res.redirect('/auth/pending');
  } catch (err) {
    req.flash('error', 'Ошибка при регистрации: ' + err.message);
    res.redirect('/auth/register');
  }
});

router.get('/login', (req, res) => {
  res.render('auth/login', { title: 'Вход в систему' });
});

// Вход через passport-local
router.post('/login',
  passport.authenticate('local', { failureRedirect: '/auth/login', successReturnToOrRedirect: '/dashboard' }),
  (req, res) => {
    if (req.user.status === 'pending') return res.redirect('/auth/pending');
    req.flash('success', `Добро пожаловать, ${req.user.username}!`);
    res.redirect('/dashboard');
  }
);

router.get('/logout', (req, res) => {
  req.logout(() => res.redirect('/auth/login'));
});

module.exports = router;
