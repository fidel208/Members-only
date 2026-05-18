const express = require("express");
const router = express.Router();
const passport = require("passport");
const pool = require("../db/pool");
const authController = require("../controllers/authController");

router.get("/signup", authController.signup_get);
router.post("/signup", authController.signup_post);

router.get("/login", (req, res) => res.render("login"));
router.post(
  "/login",
  passport.authenticate("local", {
    successRedirect: "/",
    failureRedirect: "/login",
  }),
);

router.get("/logout", (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);
    res.redirect("/");
  });
});

router.get("/join", (req, res) => {
  if (!req.user) return res.redirect("/login");
  res.render("join");
});

router.post("/join", async (req, res) => {
  if (!req.user) return res.redirect("/login");

  const SECRET_PASSCODE = process.env.CLUB_MEMBER_KEY;

  if (req.body.passcode === SECRET_PASSCODE) {
    try {
      await pool.query(
        "UPDATE users SET membership_status = true WHERE id = $1",
        [req.user.id],
      );
      res.redirect("/join");
    } catch (err) {
      console.error(err);
      res.status(500).send("Database error updating status.");
    }
  } else {
    res.render("join", { error: "Wrong passcode! The gates remain shut." });
  }
});

router.get("/new-message", (req, res) => {
  if (!req.user) return res.redirect("/login");
  res.render("new-message");
});

router.post("/new-message", async (req, res) => {
  if (!req.user) return res.redirect("/login");

  const { title, text } = req.body;

  try {
    const queryText = `
      INSERT INTO messages (title, text, user_id)
      VALUES ($1, $2, $3);
    `;
    await pool.query(queryText, [title, text, req.user.id]);

    // Redirect back to home dashboard to see the updated feed
    res.redirect("/");
  } catch (err) {
    console.error(err);
    res.status(500).send("Database error while saving message.");
  }
});

router.get("/admin", (req, res) => {
  if (!req.user) return res.redirect("/login");
  res.render("admin");
});

router.post("/admin", async (req, res) => {
  if (!req.user) return res.redirect("/login");

  const MASTER_ADMIN_KEY = process.env.CLUB_ADMIN_KE;

  if (req.body.admin_passcode === MASTER_ADMIN_KEY) {
    try {
      await pool.query("UPDATE users SET is_admin = true WHERE id = $1", [
        req.user.id,
      ]);
      res.redirect("/admin");
    } catch (err) {
      console.error(err);
      res.status(500).send("Database error updating authorization status.");
    }
  } else {
    res.render("admin", {
      error: "Access Denied. Invalid administrative key.",
    });
  }
});

router.post("/message/:id/delete", async (req, res) => {
  if (!req.user || !req.user.is_admin) {
    return res
      .status(403)
      .send("Unauthorized: You do not have permission to delete posts.");
  }

  const messageId = req.params.id;

  try {
    await pool.query("DELETE FROM messages WHERE id = $1", [messageId]);
    res.redirect("/");
  } catch (err) {
    console.error(err);
    res.status(500).send("Database error during message erasure.");
  }
});

module.exports = router;
