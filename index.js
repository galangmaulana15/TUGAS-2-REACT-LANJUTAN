const express = require("express");
const pool = require("./db");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const cors = require("cors");
require("dotenv").config();

const app = express();
app.use(express.json());
app.use(cors());

/* ================= REGISTER ================= */
app.post("/register", async (req, res) => {
  const { name, username, password } = req.body;

  if (!name || !username || !password) {
    return res.status(400).json({ message: "Semua field wajib diisi" });
  }

  try {
    const checkUser = await pool.query(
      "SELECT * FROM users WHERE username=$1",
      [username]
    );

    if (checkUser.rows.length > 0) {
      return res.status(400).json({ message: "Username sudah digunakan" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await pool.query(
      "INSERT INTO users (name, username, password) VALUES ($1,$2,$3)",
      [name, username, hashedPassword]
    );

    res.json({ message: "Register berhasil" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ================= LOGIN ================= */
app.post("/login", async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: "Semua field wajib diisi" });
  }

  try {
    const user = await pool.query(
      "SELECT * FROM users WHERE username=$1",
      [username]
    );

    if (user.rows.length === 0) {
      return res.status(400).json({ message: "User tidak ditemukan" });
    }

    const valid = await bcrypt.compare(password, user.rows[0].password);

    if (!valid) {
      return res.status(400).json({ message: "Password salah" });
    }

    const token = jwt.sign(
      { id: user.rows[0].id },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    res.json({ message: "Login berhasil", token });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ================= CREATE MOVIE ================= */
app.post("/movie", async (req, res) => {
  const { title, genre, sinopsi, language } = req.body;

  if (!title || !genre || !sinopsi || !language) {
    return res.status(400).json({ message: "Semua field wajib diisi" });
  }

  try {
    const checkMovie = await pool.query(
      "SELECT * FROM movie WHERE title=$1",
      [title]
    );

    if (checkMovie.rows.length > 0) {
      return res.status(400).json({
        message: "title movie tersebut sudah ada",
      });
    }

    await pool.query(
      "INSERT INTO movie (title, genre, sinopsi, language) VALUES ($1,$2,$3,$4)",
      [title, genre, sinopsi, language]
    );

    res.json({ message: "Movie berhasil ditambahkan" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ================= READ ================= */
app.get("/movie", async (req, res) => {
  const movies = await pool.query("SELECT * FROM movie");
  res.json(movies.rows);
});

/* ================= UPDATE ================= */
app.put("/movie/:id", async (req, res) => {
  const { id } = req.params;
  const { title, genre, sinopsi, language } = req.body;

  await pool.query(
    "UPDATE movie SET title=$1, genre=$2, sinopsi=$3, language=$4 WHERE id=$5",
    [title, genre, sinopsi, language, id]
  );

  res.json({ message: "Movie berhasil diupdate" });
});

/* ================= DELETE ================= */
app.delete("/movie/:id", async (req, res) => {
  const { id } = req.params;

  await pool.query("DELETE FROM movie WHERE id=$1", [id]);

  res.json({ message: "Movie berhasil dihapus" });
});

app.listen(3000, () => {
  console.log("Server running on port 3000");
});

