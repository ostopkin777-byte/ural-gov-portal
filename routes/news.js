const router = require("express").Router();
const News = require("../models/News");
const auth = require("../middleware/auth");

router.use(auth.requireActive);

router.get("/", async (req, res) => {
  try {
    const news = await News.find({}, {}, { sort: { pinned: -1, createdAt: -1 }, limit: 50 });
    res.render("news/list", { title: "Новости", news, bg: "/images/01_novosti.jpg" });
  } catch (err) {
    req.flash("error", "Ошибка: " + err.message);
    res.redirect("/dashboard");
  }
});

router.get("/create", auth.requireLevel(12), (req, res) => {
  res.render("news/form", { title: "Новая новость" });
});

router.post("/create", auth.requireLevel(12), async (req, res) => {
  try {
    await News.create({
      title: req.body.title,
      content: req.body.content,
      category: req.body.category || "general",
      author: req.user.id,
      author_name: req.user.username,
    });
    req.flash("success", "Новость опубликована");
    res.redirect("/news");
  } catch (err) {
    req.flash("error", "Ошибка: " + err.message);
    res.redirect("/news/create");
  }
});

router.get("/:id", async (req, res) => {
  try {
    const item = await News.findById(req.params.id);
    if (!item) { req.flash("error", "Новость не найдена"); return res.redirect("/news"); }
    await News.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } });
    item.views = (item.views || 0) + 1;
    res.render("news/view", { title: item.title, news: item });
  } catch (err) {
    req.flash("error", "Ошибка: " + err.message);
    res.redirect("/news");
  }
});

module.exports = router;
