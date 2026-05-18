const pool = require("../db/pool");
const bcrypt = require("bcryptjs");
const { body, validationResult } = require("express-validator");

const validateSignup = [
  body("first_name")
    .trim()
    .isLength({ min: 1 })
    .withMessage("First name is required.")
    .escape(),
  body("last_name")
    .trim()
    .isLength({ min: 1 })
    .withMessage("Last name is required.")
    .escape(),
  body("username")
    .isEmail()
    .withMessage("Must be a valid email address.")
    .trim()
    .normalizeEmail()
    .custom(async (value) => {
      const res = await pool.query("SELECT * FROM users WHERE username = $1", [
        value,
      ]);
      if (res.rows.length > 0) {
        throw new Error("Email is already in use.");
      }
      return true;
    }),
  body("password")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters long."),
  body("confirmPassword").custom((value, { req }) => {
    if (value !== req.body.password) {
      throw new Error("Passwords do not match.");
    }
    return true;
  }),
];

const signup_get = (req, res) => {
  res.render("signup");
};

// Handle Sign-Up Submission
const signup_post = [
  validateSignup,
  async (req, res) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).render("signup", {
        errors: errors.array(),
        data: req.body,
      });
    }

    const { first_name, last_name, username, password } = req.body;

    try {
      const hashedPassword = await bcrypt.hash(password, 10);

      // Insert into PostgreSQL
      const queryText = `
        INSERT INTO users (first_name, last_name, username, password)
        VALUES ($1, $2, $3, $4) RETURNING id;
      `;
      await pool.query(queryText, [
        first_name,
        last_name,
        username,
        hashedPassword,
      ]);

      res.redirect("/login");
    } catch (err) {
      console.error(err);
      res.status(500).send("Server Error during registration.");
    }
  },
];

module.exports = {
  signup_get,
  signup_post,
};
