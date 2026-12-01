const router = require("express").Router();
const { TestTemplate, UserTestAttempt, Question } = require("../models/Test");
const auth = require("../middleware/auth");

router.use(auth.requireActive);

router.get("/", async (req, res) => {
  try {
    const tests = await TestTemplate.find({}, null, { sort: { createdAt: -1 }, limit: 50 });
    res.render("tests/list", { title: "Тестирование", tests, bg: "/images/02_ekzameny.jpg" });
  } catch (err) {
    req.flash("error", "Ошибка: " + err.message);
    res.redirect("/dashboard");
  }
});

router.get("/create", auth.requireLevel(7), async (req, res) => {
  try {
    const questions = await Question.find({}, null, { sort: { createdAt: -1 }, limit: 200 });
    res.render("tests/create", { title: "Создать тест", questions });
  } catch (err) {
    req.flash("error", "Ошибка: " + err.message);
    res.redirect("/tests");
  }
});

router.post("/question/create", auth.requireLevel(7), async (req, res) => {
  try {
    const opts = (req.body.options || "").split("\n").map(s => s.trim()).filter(Boolean);
    await Question.create({ text: req.body.text, options: opts, correctAnswerIndex: parseInt(req.body.correctAnswerIndex) || 0 });
    req.flash("success", "Вопрос добавлен");
    res.redirect("/tests/create");
  } catch (err) {
    req.flash("error", "Ошибка: " + err.message);
    res.redirect("/tests/create");
  }
});

router.post("/create", auth.requireLevel(7), async (req, res) => {
  try {
    let ids = req.body.questionIds || [];
    if (!Array.isArray(ids)) ids = ids ? [ids] : [];
    await TestTemplate.create({
      title: req.body.title,
      description: req.body.description,
      passingScore: parseInt(req.body.passingScore) || 70,
      questions: ids,
      created_by: req.user.id,
      created_by_name: req.user.username,
    });
    req.flash("success", "Тест создан");
    res.redirect("/tests");
  } catch (err) {
    req.flash("error", "Ошибка: " + err.message);
    res.redirect("/tests/create");
  }
});

router.get("/:id/take", async (req, res) => {
  try {
    const test = await TestTemplate.findById(req.params.id);
    if (!test) { req.flash("error", "Тест не найден"); return res.redirect("/tests"); }
    const ids = Array.isArray(test.questions) ? test.questions : [];
    const questions = [];
    for (const qid of ids) { const q = await Question.findById(qid); if (q) questions.push(q); }
    res.render("tests/take", { title: test.title, test: Object.assign({}, test, { questions }) });
  } catch (err) {
    req.flash("error", "Ошибка: " + err.message);
    res.redirect("/tests");
  }
});

router.post("/:id/submit", async (req, res) => {
  try {
    const test = await TestTemplate.findById(req.params.id);
    if (!test) { req.flash("error", "Тест не найден"); return res.redirect("/tests"); }
    const ids = Array.isArray(test.questions) ? test.questions : [];
    const questions = [];
    for (const qid of ids) { const q = await Question.findById(qid); if (q) questions.push(q); }

    const answers = [];
    let correct = 0;
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      const sel = parseInt(req.body["question_" + i]);
      const isCorrect = sel === q.correctAnswerIndex;
      if (isCorrect) correct++;
      answers.push({ question: q.id, selectedOption: sel, isCorrect });
    }
    const score = questions.length ? Math.round((correct / questions.length) * 100) : 0;
    const passed = score >= (test.passingScore || 70);
    await UserTestAttempt.create({
      user_id: req.user.id, user_name: req.user.username, test_id: test.id, test_name: test.title,
      answers, score_percent: score, passed, submitted_at: new Date(),
    });
    if (passed) await User_mod().findByIdAndUpdate(req.user.id, { $inc: { testsPassed: 1 } });
    req.flash(passed ? "success" : "error", `Результат: ${score}% — ${passed ? "Сдано!" : "Не сдано"}`);
    res.redirect("/tests");
  } catch (err) {
    req.flash("error", "Ошибка: " + err.message);
    res.redirect("/tests");
  }
});

function User_mod() { return require("../models/User"); }

module.exports = router;
