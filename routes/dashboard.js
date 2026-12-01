const router = require("express").Router();
const User = require("../models/User");
const News = require("../models/News");
const Report = require("../models/Report");
const Notification = require("../models/Notification");
const auth = require("../middleware/auth");

router.use(auth.requireActive);

router.get("/", async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    const news = await News.find({}, null, { sort: { pinned: -1, createdAt: -1 }, limit: 5 });
    const unreadNotifs = await Notification.find({ user_id: req.user.id, read: false }, null, { sort: { createdAt: -1 }, limit: 5 });
    const allNotifs = await Notification.find({ user_id: req.user.id }, null, { sort: { createdAt: -1 }, limit: 20 });
    const reports = await Report.find({ user_id: req.user.id }, null, { sort: { createdAt: -1 }, limit: 5 });
    const totalReports = await Report.countDocuments({ user_id: req.user.id });
    res.render("dashboard/index", { title: "Личный кабинет", user, news, unreadNotifs, allNotifs, reports, totalReports, bg: "/images/04_plany.jpg" });
  } catch (err) { next(err); }
});

router.get("/profile", async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    res.render("dashboard/profile", { title: "Профиль", user });
  } catch (err) { next(err); }
});

router.post("/profile", async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user.id, { department: req.body.department || null });
    req.flash("success", "Профиль обновлён");
    res.redirect("/dashboard/profile");
  } catch (err) { req.flash("error", "Ошибка: " + err.message); res.redirect("/dashboard/profile"); }
});

module.exports = router;
