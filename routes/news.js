const router = require('express').Router();
const News = require('../models/News');
const auth = require('../middleware/auth');

router.use(auth.requireActive);

// Список новостей
router.get('/', async (req, res) => {
  const news = await News.find().sort({ pinned: -1, createdAt: -1 }).limit(50);
  res.render('news/list', { title: 'Новости', news, bg: '/images/01_novosti.jpg' });
});

// Просмотр новости
router.get('/:id', async (req, res) => {
  const item = await News.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } }, { new: true });
  if (!item) { req.flash('error', 'Новость не найдена'); return res.redirect('/news'); }
  res.render('news/view', { title: item.title, news: item });
});

// Создание (доступно с уровня администрации и выше + пресс-секретарь)
router.get('/create', auth.requireLevel(12), (req, res) => {
  res.render('news/form', { title: 'Новая новость' });
});

router.post('/create', auth.requireLevel(12), async (req, res) => {
  try {
    const news = new News({
      title: req.body.title,
      content: req.body.content,
      category: req.body.category,
      author: req.user._id,
      authorName: req.user.username,
      department: req.user.department,
    });
    await news.save();
    req.flash('success', 'Новость опубликована');
    res.redirect('/news');
  } catch (err) {
    req.flash('error', 'Ошибка: ' + err.message);
    res.redirect('/news/create');
  }
});

module.exports = router;
