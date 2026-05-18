const express = require("express");
const path = require("path");
const session = require("express-session");
const passport = require("./db/passport");
const authRoutes = require("./routes/authRoutes");
require("dotenv").config();
const pool = require("./db/pool");

const app = express();

app.use(express.static(path.join(__dirname, "public")));

app.set("views", path.join(__dirname, "views"));
app.set("view engine", "ejs");

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.use(
  session({
    secret: "clubhouse_secret_key",
    resave: false,
    saveUninitialized: false,
  }),
);

app.use(passport.initialize());
app.use(passport.session());

app.use((req, res, next) => {
  res.locals.currentUser = req.user;
  next();
});

// Routes
app.use("/", authRoutes);

app.get("/", async (req, res) => {
  try {
    const queryText = `
      SELECT messages.id, messages.title, messages.text, messages.timestamp, 
             users.first_name, users.last_name
      FROM messages
      JOIN users ON messages.user_id = users.id
      ORDER BY messages.timestamp DESC;
    `;
    const { rows: messages } = await pool.query(queryText);

    res.render("index", { messages: messages });
  } catch (err) {
    console.error(err);
    res.render("index", { messages: [] });
  }
});

const PORT = process.env.PORT || 10000; // Render defaults to 10000 if PORT isn't set
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Clubhouse server running on port ${PORT}`);
});
