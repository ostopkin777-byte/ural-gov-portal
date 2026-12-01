const router = require('express').Router();
const Meeting = require('../models/Meeting');
const auth = require('../middleware/auth');

router.use(auth.requireActive);

// Список собраний
router.get('/', async (req, res) => {
  const meetings = await Meeting.find().sort({ datetime: -1 }).limit(50);
  res.render('meetings/list', { title: 'Собрания', meetings, bg: '/images/05_sobraniya.jpg' });
});

// Создание собрания
router.get('/create', auth.requireLevel(7), (req, res) => {
  res.render('meetings/form', { title: 'Новое собрание' });
});

router.post('/create', auth.requireLevel(7), async (req, res) => {
  try {
    const meeting = new Meeting({
      title: req.body.title,
      description: req.body.description,
      datetime: req.body.datetime ? new Date(req.body.datetime) : new Date(),
      location: req.body.location || 'Онлайн',
      createdBy: req.user._id,
      createdByName: req.user.username,
    });
    await meeting.save();
    req.flash('success', 'Собрание запланировано');
    res.redirect('/meetings');
  } catch (err) {
    req.flash('error', 'Ошибка: ' + err.message);
    res.redirect('/meetings/create');
  }
});

// Запись протокола
router.post('/:id/protocol', auth.requireLevel(7), async (req, res) => {
  await Meeting.findByIdAndUpdate(req.params.id, {
    protocol: req.body.protocol,
    status: 'completed'
  });
  req.flash('success', 'Протокол сохранён');
  res.redirect('/meetings');
});

module.exports = router;
