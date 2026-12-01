const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Report = require('../models/Report');
const auth = require('../middleware/auth');

router.use(auth.requireActive);

// Настройка загрузки файлов
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = 'uploads';
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname);
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB
});

// Список отчётов пользователя
router.get('/', async (req, res) => {
  const reports = await Report.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.render('reports/list', { title: 'Мои отчёты', reports, bg: '/images/03_zadachi.jpg' });
});

// Форма создания отчёта
router.get('/create', (req, res) => {
  res.render('reports/create', { title: 'Новый отчёт' });
});

// Создание отчёта с файлами
router.post('/create', upload.array('attachments', 5), async (req, res) => {
  try {
    const attachments = (req.files || []).map(f => ({
      filename: f.filename,
      originalName: f.originalname,
      path: '/uploads/' + f.filename,
      size: f.size
    }));

    const report = new Report({
      title: req.body.title,
      description: req.body.description,
      category: req.body.category || 'daily',
      user: req.user._id,
      userName: req.user.username,
      role: req.user.roles && req.user.roles[0] ? req.user.roles[0] : 'pending',
      department: req.user.department,
      attachments
    });
    await report.save();

    const User = require('../models/User');
    await User.findByIdAndUpdate(req.user._id, { $inc: { reportsCount: 1 } });

    req.flash('success', 'Отчёт прикреплён и ожидает проверки');
    res.redirect('/reports');
  } catch (err) {
    req.flash('error', 'Ошибка: ' + err.message);
    res.redirect('/reports/create');
  }
});

// Просмотр отчёта
router.get('/:id', async (req, res) => {
  const report = await Report.findById(req.params.id).populate('reviewedBy');
  if (!report) { req.flash('error', 'Отчёт не найден'); return res.redirect('/reports'); }
  res.render('reports/view', { title: 'Отчёт: ' + report.title, report });
});

// Проверка отчёта (админ)
router.post('/:id/review', auth.requireLevel(7), async (req, res) => {
  const { status, comment } = req.body;
  await Report.findByIdAndUpdate(req.params.id, {
    status,
    reviewedBy: req.user._id,
    reviewedAt: new Date(),
    reviewComment: comment
  });
  req.flash('success', 'Отчёт проверен');
  res.redirect('/reports');
});

module.exports = router;
