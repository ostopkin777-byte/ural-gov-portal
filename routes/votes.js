const router = require('express').Router();
const Vote = require('../models/Vote');
const auth = require('../middleware/auth');

router.use(auth.requireActive);

// Список голосований
router.get('/', async (req, res) => {
  const votes = await Vote.find().sort({ createdAt: -1 }).limit(50);
  res.render('votes/list', { title: 'Голосования', votes, bg: '/images/06_zayavleniya.jpg' });
});

// Создание голосования
router.get('/create', auth.requireLevel(7), (req, res) => {
  res.render('votes/form', { title: 'Новое голосование' });
});

router.post('/create', auth.requireLevel(7), async (req, res) => {
  try {
    const options = (req.body.options || '')
      .split('\n')
      .map(s => s.trim())
      .filter(Boolean)
      .map(text => ({ text, votes: [] }));

    const vote = new Vote({
      title: req.body.title,
      description: req.body.description,
      options,
      createdBy: req.user._id,
      createdByName: req.user.username,
      deadline: req.body.deadline ? new Date(req.body.deadline) : null,
    });
    await vote.save();
    req.flash('success', 'Голосование создано');
    res.redirect('/votes');
  } catch (err) {
    req.flash('error', 'Ошибка: ' + err.message);
    res.redirect('/votes/create');
  }
});

// Голосование
router.post('/:id/vote', async (req, res) => {
  const vote = await Vote.findById(req.params.id);
  if (!vote || vote.status !== 'active') {
    req.flash('error', 'Голосование недоступно');
    return res.redirect('/votes');
  }
  const optIdx = parseInt(req.body.option);
  if (isNaN(optIdx) || !vote.options[optIdx]) {
    req.flash('error', 'Неверный вариант');
    return res.redirect(`/votes`);
  }
  // Проверка повторного голосования
  const userId = req.user._id;
  const alreadyVoted = vote.options.some(o => o.votes.some(v => v.equals(userId)));
  if (alreadyVoted && !vote.allowMultipleVotes) {
    req.flash('error', 'Вы уже голосовали');
    return res.redirect('/votes');
  }
  vote.options[optIdx].votes.push(userId);
  await vote.save();
  req.flash('success', 'Голос принят!');
  res.redirect('/votes');
});

// Закрытие голосования
router.post('/:id/close', auth.requireLevel(7), async (req, res) => {
  await Vote.findByIdAndUpdate(req.params.id, { status: 'closed' });
  req.flash('success', 'Голосование закрыто');
  res.redirect('/votes');
});

// Результаты
router.get('/:id/results', async (req, res) => {
  const vote = await Vote.findById(req.params.id);
  if (!vote) { req.flash('error', 'Голосование не найдено'); return res.redirect('/votes'); }
  res.render('votes/results', { title: 'Результаты: ' + vote.title, vote });
});

module.exports = router;
