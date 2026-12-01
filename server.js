require('dotenv').config();
const express = require('express');
const session = require('express-session');
const mongoose = require('mongoose');
const path = require('path');
const { connectDB } = require('./config/db');
const { ROLES } = require('./models/User');

const app = express();
const PORT = process.env.PORT || 3000;

// Подключение к БД
connectDB();

// Настройка EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Статика
app.use(express.static(path.join(__dirname, 'public')));
app.use('/images', express.static(path.join(__dirname, 'images')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(require('method-override')('_method'));

// Сессии
app.use(session({
  secret: process.env.SESSION_SECRET || 'ural-online-gov-2026',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 24 * 60 * 60 * 1000 } // 24 часа
}));

// Passport (заглушка, так как passport-local требует отдельной настройки)
const passport = require('passport');
app.use(passport.initialize());
app.use(passport.session());

// Сериализация пользователя в сессию
passport.serializeUser((user, done) => {
  done(null, user._id);
});

// Десериализация пользователя из сессии
passport.deserializeUser(async (id, done) => {
  try {
    const User = require('./models/User');
    const user = await User.findById(id);
    done(null, user);
  } catch (e) {
    done(e, null);
  }
});

// Flash-сообщения (через сессию)
app.use((req, res, next) => {
  req.flash = (name, msg) => {
    if (!req.session._flash) req.session._flash = [];
    req.session._flash.push({ name, msg });
  };
  const msgs = req.session._flash || [];
  res.locals.flash = msgs.length ? msgs.pop() : null;
  req.session._flash = [];
  res.locals.ROLES = ROLES;
  res.locals.NOTICE = '⚠️ Данный сайт не имеет отношения к реальному правительству и предназначен только для проекта "Уральск Онлайн" (RP-проект)';
  res.locals.currentUser = req.user || null;
  res.locals.isAuthenticated = req.isAuthenticated ? req.isAuthenticated() : false;
  next();
});

// Подключение маршрутов
const authRoutes = require('./routes/auth');
const dashboardRoutes = require('./routes/dashboard');
const adminRoutes = require('./routes/admin');
const newsRoutes = require('./routes/news');
const votesRoutes = require('./routes/votes');
const meetingsRoutes = require('./routes/meetings');
const testsRoutes = require('./routes/tests');
const reportsRoutes = require('./routes/reports');

app.use('/auth', authRoutes);
app.use('/dashboard', dashboardRoutes);
app.use('/admin', adminRoutes);
app.use('/news', newsRoutes);
app.use('/votes', votesRoutes);
app.use('/meetings', meetingsRoutes);
app.use('/tests', testsRoutes);
app.use('/reports', reportsRoutes);

// Главная страница
app.get('/', (req, res) => {
  res.redirect('/dashboard');
});

// Страница ожидания одобрения
app.get('/auth/pending', (req, res) => {
  res.render('auth/pending');
});

// Страница 404
app.use((req, res) => {
  res.status(404).render('partials/error', { title: 'Страница не найдена' });
});

// Запуск сервера
app.listen(PORT, () => {
  console.log(`\n🚀 Сайт Правительства Уральск Онлайн запущен!`);
  console.log(`📍 http://localhost:${PORT}`);
  console.log(`📝 Зарегистрируйте первого пользователя через /auth/register`);
  console.log(`🔧 Перейдите на страницу профиля и вручную вставьте роли: ["sysadmin"]\n`);
});

module.exports = app;
