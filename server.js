require("dotenv").config();
const express = require("express");
const { engine } = require("express-handlebars");
const mysql = require("mysql2/promise");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 3000;
const uploadDir = path.join(__dirname, "public", "uploads");
fs.mkdirSync(uploadDir, { recursive: true });

app.engine("hbs", engine({
  extname: ".hbs",
  defaultLayout: "main",
  layoutsDir: "./views/layouts",
  helpers: {
    year: () => new Date().getFullYear(),
    split: value => String(value || "").split(",").map(item => item.trim()).filter(Boolean),
    formatNumber: index => String(index + 1).padStart(2, "0"),
    projectSymbol: index => ["⌘", "◈", "▤", "✦", "⌁"][index % 5]
  }
}));
app.set("view engine", "hbs");
app.set("views", "./views");
app.use(express.static("public"));
app.use(express.urlencoded({ extended: false }));

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ...(process.env.DB_SSL === "true" ? {
    ssl: process.env.DB_SSL_CA
      ? { ca: fs.readFileSync(process.env.DB_SSL_CA, "utf8"), minVersion: "TLSv1.2" }
      : { minVersion: "TLSv1.2" }
  } : {}),
  waitForConnections: true,
  connectionLimit: 10
});
app.use(session({
  secret: process.env.SESSION_SECRET || "change-this-development-secret",
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 1000 * 60 * 60 * 4
  }
}));



const storage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, uploadDir),
  filename: (_, file, cb) => {
    const safeExt = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2, 9)}${safeExt}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (_, file, cb) => {
    if (/^image\/(jpeg|png|webp|gif)$/.test(file.mimetype)) return cb(null, true);
    cb(new Error("Only JPG, PNG, WEBP, or GIF image files are allowed."));
  }
});

function requireAdmin(req, res, next) {
  if (req.session && req.session.isAdmin) return next();
  res.redirect("/admin/login");
}
function cleanUrl(value) {
  const url = String(value || "").trim();
  if (!url) return null;
  if (!/^https?:\/\//i.test(url)) throw new Error("URLs must start with http:// or https://");
  return url;
}
function deleteUploadedImage(imagePath) {
  if (!imagePath || !imagePath.startsWith("/uploads/")) return;
  const full = path.join(__dirname, "public", imagePath.replace(/^\//, ""));
  if (full.startsWith(uploadDir) && fs.existsSync(full)) fs.unlinkSync(full);
}

app.get("/", async (req, res) => {
  try {
    const [projects] = await pool.query(
      "SELECT id, title, description, tech_stack, project_url, github_url, image_path, featured FROM projects ORDER BY featured DESC, created_at DESC"
    );
    res.render("home", {
      pageTitle: "Developer Portfolio",
      projects,
      featuredCount: projects.filter(p => p.featured).length
    });
  } catch (error) {
    console.error("Could not load projects:", error.message);
    res.status(500).render("error", {
      pageTitle: "Database connection issue",
      message: "The portfolio could not load its projects. Check your MySQL settings and run database.sql."
    });
  }
});

app.get("/health", (_, res) => res.json({ status: "ok" }));

app.get("/admin/login", (req, res) => {
  if (req.session.isAdmin) return res.redirect("/admin");
  res.render("admin/login", { pageTitle: "Admin login", layout: false, error: null });
});
app.post("/admin/login", async (req, res) => {
  const username = String(req.body.username || "");
  const password = String(req.body.password || "");
  const expectedUsername = process.env.ADMIN_USERNAME || "admin";
  const hash = process.env.ADMIN_PASSWORD_HASH || "";
  const valid = username === expectedUsername && hash && await bcrypt.compare(password, hash).catch(() => false);
  if (!valid) return res.status(401).render("admin/login", {
    pageTitle: "Admin login", layout: false, error: "Incorrect username or password."
  });
  req.session.regenerate(err => {
    if (err) return res.status(500).send("Could not create admin session.");
    req.session.isAdmin = true;
    res.redirect("/admin");
  });
});
app.post("/admin/logout", requireAdmin, (req, res) => {
  req.session.destroy(() => res.redirect("/admin/login"));
});

app.get("/admin", requireAdmin, async (_, res) => {
  const [projects] = await pool.query("SELECT id, title, featured, created_at FROM projects ORDER BY created_at DESC");
  res.render("admin/dashboard", { pageTitle: "Manage projects", projects });
});
app.get("/admin/projects/new", requireAdmin, (_, res) => {
  res.render("admin/project-form", { pageTitle: "Add project", project: null, error: null });
});
app.post("/admin/projects", requireAdmin, upload.single("image"), async (req, res) => {
  try {
    const { title, description, tech_stack, featured } = req.body;
    const projectUrl = cleanUrl(req.body.project_url);
    const githubUrl = cleanUrl(req.body.github_url);
    const imagePath = req.file ? `/uploads/${req.file.filename}` : null;
    await pool.execute(
      "INSERT INTO projects (title, description, tech_stack, project_url, github_url, featured, image_path) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [title.trim(), description.trim(), tech_stack.trim(), projectUrl, githubUrl, featured === "1" ? 1 : 0, imagePath]
    );
    res.redirect("/admin");
  } catch (error) {
    if (req.file) deleteUploadedImage(`/uploads/${req.file.filename}`);
    res.status(400).render("admin/project-form", {
      pageTitle: "Add project", project: req.body, error: error.message
    });
  }
});
app.get("/admin/projects/:id/edit", requireAdmin, async (req, res) => {
  const [rows] = await pool.execute("SELECT * FROM projects WHERE id = ?", [req.params.id]);
  if (!rows.length) return res.status(404).send("Project not found.");
  res.render("admin/project-form", { pageTitle: "Edit project", project: rows[0], error: null });
});
app.post("/admin/projects/:id", requireAdmin, upload.single("image"), async (req, res) => {
  try {
    const [rows] = await pool.execute("SELECT * FROM projects WHERE id = ?", [req.params.id]);
    if (!rows.length) return res.status(404).send("Project not found.");
    const project = rows[0];
    const imagePath = req.file ? `/uploads/${req.file.filename}` : project.image_path;
    await pool.execute(
      "UPDATE projects SET title=?, description=?, tech_stack=?, project_url=?, github_url=?, featured=?, image_path=? WHERE id=?",
      [
        req.body.title.trim(), req.body.description.trim(), req.body.tech_stack.trim(),
        cleanUrl(req.body.project_url), cleanUrl(req.body.github_url),
        req.body.featured === "1" ? 1 : 0, imagePath, req.params.id
      ]
    );
    if (req.file) deleteUploadedImage(project.image_path);
    res.redirect("/admin");
  } catch (error) {
    if (req.file) deleteUploadedImage(`/uploads/${req.file.filename}`);
    res.status(400).render("admin/project-form", {
      pageTitle: "Edit project", project: { ...req.body, id: req.params.id }, error: error.message
    });
  }
});
app.post("/admin/projects/:id/delete", requireAdmin, async (req, res) => {
  const [rows] = await pool.execute("SELECT image_path FROM projects WHERE id = ?", [req.params.id]);
  await pool.execute("DELETE FROM projects WHERE id = ?", [req.params.id]);
  if (rows[0]) deleteUploadedImage(rows[0].image_path);
  res.redirect("/admin");
});

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError || err.message) {
    return res.status(400).send(err.message || "Upload error.");
  }
  next(err);
});

app.listen(PORT, () => console.log(`Portfolio running at http://localhost:${PORT}`));
