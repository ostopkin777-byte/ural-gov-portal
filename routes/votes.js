const router = require("express").Router();
const Vote = require("../models/Vote");
const auth = require("../middleware/auth");

router.use(auth.requireActive);

router.get("/", async (req, res) => {
  try {
    const votes = await Vote.find({}, {}, { sort: { createdAt: -1 }, limit: 50 });
    res.render("votes/list", { title: "Голосования", votes, bg: "/images/06_zayavleniya.jpg" });
  } catch (err) {
    req.flash("error", "Ошибка: " + err.message);
    res.redirect("/dashboard");
  }
});

router.get("/create", auth.requireLevel(7), (req, res) => {
  res.render("votes/form", { title: "Новое голосование" });
});

router.post("/create", auth.requireLevel(7), async (req, res) => {
  try {
    const options = (req.body.options || "").split("\n").map(s => s.trim()).filter(Boolean).map(text => ({ text, votes: [] }));
    if (options.length < 2) { req.flash("error", "Нужно минимум 2 варианта"); return res.redirect("/votes/create"); }
    await Vote.create({
      title: req.body.title,
      description: req.body.description,
      options,
      created_by: req.user.id,
      created_by_name: req.user.username,
      eligible_roles: req.body.eligible_roles || [],
      deadline: req.body.deadline ? new Date(req.body.deadline) : null,
    });
    req.flash("success", "Голосование создано");
    res.redirect("/votes");
  } catch (err) {
    req.flash("error", "Ошибка: " + err.message);
    res.redirect("/votes/create");
  }
});

router.post("/:id/vote", async (req, res) => {
  try {
    const vote = await Vote.findById(req.params.id);
    if (!vote || vote.status !== "active") { req.flash("error", "Голосование недоступно"); return res.redirect("/votes"); }
    const optIdx = parseInt(req.body.optionIndex);
    if (isNaN(optIdx) || !vote.options[optIdx]) { req.flash("error", "Неверный вариант"); return res.redirect("/votes"); }
    const userId = req.user.id;
    const alreadyVoted = vote.options.some(o => (o.votes || []).some(v => String(v) === String(userId)));
    if (alreadyVoted && !vote.allowMultipleVotes) { req.flash("error", "Вы уже голосовали"); return res.redirect("/votes"); }
    vote.options[optIdx].votes = (vote.options[optIdx].votes || []).concat([userId]);
    await Vote.findByIdAndUpdate(vote.id, { $set: { options: vote.options } });
    req.flash("success", "Голос принят!");
    res.redirect("/votes");
  } catch (err) {
    req.flash("error", "Ошибка: " + err.message);
    res.redirect("/votes");
  }
});

router.post("/:id/close", auth.requireLevel(7), async (req, res) => {
  try {
    await Vote.findByIdAndUpdate(req.params.id, { $set: { status: "closed" } });
    req.flash("success", "Голосование закрыто");
    res.redirect("/votes");
  } catch (err) {
    req.flash("error", "Ошибка: " + err.message);
    res.redirect("/votes");
  }
});

module.exports = router;
