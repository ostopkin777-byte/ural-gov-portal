const router = require("express").Router();
const Meeting = require("../models/Meeting");
const auth = require("../middleware/auth");

router.use(auth.requireActive);

router.get("/", async (req, res) => {
  try {
    const meetings = await Meeting.find({}, {}, { sort: { datetime: -1 }, limit: 50 });
    res.render("meetings/list", { title: "Собрания", meetings, bg: "/images/04_plany.jpg" });
  } catch (err) {
    req.flash("error", "Ошибка: " + err.message);
    res.redirect("/dashboard");
  }
});

router.get("/create", auth.requireLevel(7), (req, res) => {
  res.render("meetings/form", { title: "Новое собрание" });
});

router.post("/create", auth.requireLevel(7), async (req, res) => {
  try {
    await Meeting.create({
      title: req.body.title,
      description: req.body.description,
      datetime: req.body.datetime || new Date(),
      location: req.body.location || "Онлайн",
      created_by: req.user.id,
      created_by_name: req.user.username,
      attendees: req.body.attendees || [],
      invited_roles: req.body.invited_roles || [],
    });
    req.flash("success", "Собрание запланировано");
    res.redirect("/meetings");
  } catch (err) {
    req.flash("error", "Ошибка: " + err.message);
    res.redirect("/meetings/create");
  }
});

router.post("/:id/protocol", auth.requireLevel(7), async (req, res) => {
  try {
    await Meeting.findByIdAndUpdate(req.params.id, {
      $set: { protocol: req.body.protocol, status: "completed" },
    });
    req.flash("success", "Протокол сохранён");
    res.redirect("/meetings");
  } catch (err) {
    req.flash("error", "Ошибка: " + err.message);
    res.redirect("/meetings");
  }
});

module.exports = router;
