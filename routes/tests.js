const router = require('express').Router();
const { TestTemplate, UserTestAttempt, Question } = require('../models/Test');
const auth = require('../middleware/auth');

router.use(auth.requireActive);

// Список тестов
router.get('/', async (req, res) => {
  const tests = await TestTemplate.find().sort({ createdAt: -1 }).limit(50);
  res.render('tests/list', { title: 'Тестирование', tests, bg: '/images/02_ekzameny.jpg' });
});

// Создание теста (админ)
router.get('/create', auth.requireLevel(7), (req, res) => {
  res.render('tests/create', { title: 'Создать тест' });
});

// Добавить вопрос
router.post('/question/create', auth.requireLevel(7), async (req, res) => {
  try {
    const { text, options, correctAnswerIndex } = req.body;
    const opts = options.split('\n').map(s => s.trim()).filter(Boolean);
    const q = new Question({
      text,
      options: opts,
      correctAnswerIndex: parseInt(correctAnswerIndex) || 0
    });
    await q.save();
    req.flash('success', 'Вопрос добавлен');
    res.redirect('/tests/create');
  } catch (err) {
    req.flash('error', 'Ошибка: ' + err.message);
    res.redirect('/tests/create');
  }
});

// Создание теста из вопросов
router.post('/create', auth.requireLevel(7), async (req, res) => {
  try {
    const { title, description, passingScore, questionIds } = req.body;
    const ids = Array.isArray(questionIds) ? questionIds : (questionIds ? [questionIds] : []);
    const test = new TestTemplate({
      title,
      description,
      passingScore: parseInt(passingScore) || 70,
      questions: ids,
      createdBy: req.user._id,
      createdByName: req.user.username,
    });
    await test.save();
    req.flash('success', 'Тест создан');
    res.redirect('/tests');
  } catch (err) {
    req.flash('error', 'Ошибка: ' + err.message);
    res.redirect('/tests/create');
  }
});

// Пройти тест
router.get('/:id/take', async (req, res) => {
  const test = await TestTemplate.findById(req.params.id).populate('questions');
  if (!test) { req.flash('error', 'Тест не найден'); return res.redirect('/tests'); }
  res.render('tests/take', { title: test.title, test });
});

// Отправить ответы
router.post('/:id/submit', async (req, res) => {
  const test = await TestTemplate.findById(req.params.id).populate('questions');
  if (!test) { req.flash('error', 'Тест не найден'); return res.redirect('/tests'); }

  const answers = [];
  let correctCount = 0;

  for (let i = 0; i < test.questions.length; i++) {
    const q = test.questions[i];
    const selected = parseInt(req.body[`question_${i}`]);
    const isCorrect = selected === q.correctAnswerIndex;
    if (isCorrect) correctCount++;
    answers.push({ question: q._id, selectedOption: selected, isCorrect });
  }

  const scorePercent = Math.round((correctCount / test.questions.length) * 100);
  const passed = scorePercent >= test.passingScore;

  const attempt = new UserTestAttempt({
    user: req.user._id,
    userName: req.user.username,
    test: test._id,
    testName: test.title,
    answers,
    scorePercent,
    passed,
    submittedAt: new Date(),
  });
  await attempt.save();

  // Обновляем счётчик в профиле
  if (passed) {
    const User = require('../models/User');
    await User.findByIdAndUpdate(req.user._id, { $inc: { testsPassed: 1 } });
  }

  req.flash(passed ? 'success' : 'error',
    `Результат: ${scorePercent}% — ${passed ? 'Сдано! ✅' : 'Не сдано ❌'}`);
  res.redirect('/tests');
});

module.exports = router;
