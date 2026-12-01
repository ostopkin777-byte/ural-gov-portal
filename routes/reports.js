const router = require("express").Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const Report = require("../models/Report");
const User = require("../models/User");
const Notification = require("../models/Notification");
const auth = require("../middleware/auth");

router.use(auth.requireActive);

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = "uploads";
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + "-" + Math.round(Math.random() * 1E9) + path.extname(file.originalname);
    cb(null, uniqueName);
  }
});

const upload = multer({ storage, limits: { fileSize: 50 * 1024 * 1024 } });

router.get("/", async (req, res) => {
  try {
    const reports = await Report.find({ user_id: req.user.id }, {}, { sort: { createdAt: -1 }, limit: 50 });
    res.render("reports/list", { title: "Мои отчёты", reports, bg: "/images/03_zadachi.jpg" });
  } catch (err) {
    req.flash("error", "Ошибка: " + err.message);
    res.redirect("/dashboard");
  }
});

router.get("/create", (req, res) => {
  res.render("reports/create", { title: "Новый отчёт" });
});

router.post("/create", upload.array("attachments", 5), async (req, res) => {
  try {
    const attachments = (req.files || []).map(f => ({ filename: f.filename, originalName: f.originalname, path: "/uploads/" + f.filename, size: f.size }));
    const report = await Report.create({
      title: req.body.title,
      description: req.body.description,
      category: req.body.category || "daily",
      user_id: req.user.id,
      user_name: req.user.username,
      role: req.user.roles && req.user.roles[0] ? req.user.roles[0] : "pending",
      department: req.user.department,
      attachments,
      status: "pending",
    });
    // Уведомление админам
    const admins = await User.find({ roles: ["sysadmin"] }, {}, { limit: 10 });
    for (const admin of admins) {
      await Notification.create({ user_id: admin.id, title: "Новый отчёт", content: `${req.user.username} подал отчёт "${req.body.title}"`, link: `/admin/reports/${report.id}`, icon: "📋", priority: "warning" });
    }
    await User.findByIdAndUpdate(req.user.id, { $inc: { reportsCount: 1 } });
    req.flash("success", "Отчёт прикреплён и ожидает проверки");
    res.redirect("/reports");
  } catch (err) {
    req.flash("error", "Ошибка: " + err.message);
    res.redirect("/reports/create");
  }
});

router.get("/:id", async (req, res) => {
  try {
    const report = await Report.findById(req.params.id);
    if (!report) { req.flash("error", "Отчёт не найден"); return res.redirect("/reports"); }
    res.render("reports/view", { title: "Отчёт: " + report.title, report });
  } catch (err) {
    req.flash("error", "Ошибка: " + err.message);
    res.redirect("/reports");
  }
});

router.post("/:id/review", auth.requireLevel(7), async (req, res) => {
  try {
    const { status, comment } = req.body;
    await Report.findByIdAndUpdate(req.params.id, { $set: { status, reviewedBy: req.user.id, reviewedAt: new Date(), reviewComment: comment } });
    req.flash("success", "Отчёт проверен");
    res.redirect("/reports");
  } catch (err) {
    req.flash("error", "Ошибка: " + err.message);
    res.redirect("/reports");
  }
});

module.exports = router;
