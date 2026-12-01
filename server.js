require('dotenv').config();
const express = require('express');
const session = require('express-session');
const passport = require('passport');
const path = require('path');
const bcrypt = require('bcryptjs');
const { connectDB } = require('./config/db');
const { ROLES, getHighestLevel, canGrantRole, getPrimaryRole, getRoleNames, getRoleInfo } = require('./models/User');

const app = express();
const PORT = process.env.PORT || 3000;

connectDB();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.static(path.join(__dirname, 'public')));
app.use('/images', express.static(path.join(__dirname, 'images')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(require('method-override')('_method'));

app.use(session({
  secret: process.env.SESSION_SECRET || 'ural-online-gov-2026-change-me',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 24 * 60 * 60 * 1000 }
}));

const LocalStrategy = require('passport-local').Strategy;
app.use(passport.initialize());
app.use(passport.session());

passport.use(new LocalStrategy(async (username, password, done) => {
  try {
    const User = require('./models/User');
    const user = await User.findOne({ username });
    if (!user) return done(null, false, { message: 'Неверное имя пользователя' });
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return done(null, false, { message: 'Неверный пароль' });
    if (user.status === 'banned' || user.status === 'suspended')
      return done(null, false, { message: 'Аккаунт заблокирован' });
    await User.findByIdAndUpdate(user.id, { lastLogin: new Date() });
    return done(null, user);
  } catch (e) { return done(e); }
}));

passport.serializeUser((user, done) => done(null, user.id));

passport.deserializeUser(async (id, done) => {
  try {
    const User = require('./models/User');
    const user = await User.findById(id);
    if (user) attachUserMethods(user);
    done(null, user);
  } catch (e) { done(e, null); }
});

function attachUserMethods(user) {
  if (!user) return;
  user.getHighestLevel = () => getHighestLevel(user);
  user.canGrantRole = (role) => canGrantRole(user, role);
  user.getPrimaryRole = () => getPrimaryRole(user);
  user.getRoleNames = () => getRoleNames(user);
  user.getRoleInfo = () => getRoleInfo(user);
}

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

app.use((req, res, next) => {
  if (req.user) attachUserMethods(req.user);
  next();
});

app.use('/auth', require('./routes/auth'));
app.use('/dashboard', require('./routes/dashboard'));
app.use('/admin', require('./routes/admin'));
app.use('/news', require('./routes/news'));
app.use('/votes', require('./routes/votes'));
app.use('/meetings', require('./routes/meetings'));
app.use('/tests', require('./routes/tests'));
app.use('/reports', require('./routes/reports'));

app.get('/', (req, res) => res.redirect('/dashboard'));

app.get('/auth/pending', (req, res) => {
  if (!req.isAuthenticated()) return res.redirect('/auth/login');
  res.render('auth/pending', { title: 'Ожидание одобрения' });
});

app.use((req, res) => res.status(404).render('partials/error', { title: 'Страница не найдена' }));

app.listen(PORT, () => {
  console.log(`\n🚀 Сайт Правительства Уральск Онлайн запущен!`);
  console.log(`📍 http://localhost:${PORT}`);
  console.log(`📝 Зарегистрируйтесь через /auth/register`);
  console.log(`🔧 Первый админ создаётся автоматически: admin / admin123\n`);
});

module.exports = app;
