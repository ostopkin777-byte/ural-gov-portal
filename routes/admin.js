const router = require("express").Router();
const User = require("../models/User");
const News = require("../models/News");
const Vote = require("../models/Vote");
const Meeting = require("../models/Meeting");
const Report = require("../models/Report");
const Notification = require("../models/Notification");
const auth = require("../middleware/auth");

router.use(auth.requireActive);

// Главная админ-панель
router.get("/", async (req, res) => {
  try {
    const users = await User.find({}, {}, { sort: { createdAt: -1 }, limit: 50 });
    const news = await News.find({}, {}, { sort: { pinned: -1, createdAt: -1 }, limit: 10 });
    const votes = await Vote.find({}, {}, { sort: { createdAt: -1 }, limit: 10 });
    const meetings = await Meeting.find({}, {}, { sort: { datetime: -1 }, limit: 10 });
    const reports = await Report.find({}, {}, { sort: { createdAt: -1 }, limit: 10 });
    const unreadNotifs = await Notification.find({ user_id: req.user.id, read: false }, {}, { sort: { createdAt: -1 }, limit: 10 });
    const pendingUsers = await User.find({ status: "pending" }, {}, { sort: { createdAt: -1 } });
    res.render("admin/index", {
      title: "Админ-панель",
      users,
      news,
      votes,
      meetings,
      reports,
      unreadNotifs,
      pendingUsers,
      totalUsers: users.length,
      bg: "/images/04_plany.jpg",
    });
  } catch (err) {
    req.flash("error", "Ошибка: " + err.message);
    res.redirect("/dashboard");
  }
});

// Управление пользователями
router.get("/users/:id/roles", async (req, res) => {
  try {
    const target = await User.findById(req.params.id);
    if (!target) { req.flash("error", "Пользователь не найден"); return res.redirect("/admin"); }
    res.render("admin/roles", { title: `Роли: ${target.username}`, target, grantable: Object.fromEntries(Object.entries(User.ROLES).filter(([k]) => auth.canGrantRole(req.user, k))) });
  } catch (err) {
    req.flash("error", "Ошибка: " + err.message);
    res.redirect("/admin");
  }
});

router.post("/users/:id/approve", async (req, res) => {
  try {
    const role = req.body.role;
    await User.findByIdAndUpdate(req.params.id, { status: "active", roles: role ? [role] : [] });
    req.flash("success", "Пользователь одобрен");
    res.redirect("/admin");
  } catch (err) {
    req.flash("error", "Ошибка: " + err.message);
    res.redirect("/admin");
  }
});

router.post("/users/:id/reject", async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.params.id, { status: "suspended" });
    req.flash("success", "Отклонено");
    res.redirect("/admin");
  } catch (err) {
    req.flash("error", "Ошибка: " + err.message);
    res.redirect("/admin");
  }
});

router.post("/users/:id/roles", async (req, res) => {
  try {
    const newRoles = Array.isArray(req.body.roles) ? req.body.roles : (req.body.roles ? [req.body.roles] : []);
    await User.findByIdAndUpdate(req.params.id, { $set: { roles: [...new Set(newRoles)] } });
    req.flash("success", "Роли обновлены");
    res.redirect("/admin");
  } catch (err) {
    req.flash("error", "Ошибка: " + err.message);
    res.redirect("/admin");
  }
});

router.post("/users/:id/status", async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.params.id, { status: req.body.status });
    req.flash("success", "Статус изменён");
    res.redirect("/admin");
  } catch (err) {
    req.flash("error", "Ошибка: " + err.message);
    res.redirect("/admin");
  }
});

module.exports = router;
