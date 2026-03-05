require("dotenv").config();

const fs = require("fs");
const path = require("path");
const express = require("express");
const session = require("express-session");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const { MongoStore } = require("connect-mongo");

const connectDB = require("./src/config/db");
const authRoutes = require("./src/routes/authRoutes");
const dashboardRoutes = require("./src/routes/dashboardRoutes");

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const uploadsDir = path.join(__dirname, "uploads");

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

connectDB();

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(
  helmet({
    contentSecurityPolicy: false
  })
);
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));
app.use("/uploads", express.static(uploadsDir));

const sessionConfig = {
  name: "secret_cloud_sid",
  secret: process.env.SESSION_SECRET || "replace-with-a-real-secret",
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 1000 * 60 * 60 * 24 * 7
  }
};

const useMongoSessionStore = process.env.USE_MONGO_SESSION_STORE === "true";

if (useMongoSessionStore && process.env.MONGO_URI) {
  sessionConfig.store = MongoStore.create({
    mongoUrl: process.env.MONGO_URI,
    collectionName: "sessions",
    mongoOptions: {
      serverSelectionTimeoutMS: 5000
    }
  });
}

app.use(session(sessionConfig));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: "Too many attempts from this IP. Please try again in 15 minutes."
});

app.use(["/login", "/register", "/forgot-password", "/reset-password"], authLimiter);

app.use((req, res, next) => {
  res.locals.currentUser = req.session.user || null;
  res.locals.error = req.session.error || null;
  res.locals.success = req.session.success || null;
  req.session.error = null;
  req.session.success = null;
  next();
});

app.get("/", (req, res) => {
  if (req.session.user) {
    return res.redirect("/dashboard");
  }
  return res.redirect("/login");
});

app.use(authRoutes);
app.use(dashboardRoutes);

app.use((req, res) => {
  return res.status(404).render("404", {
    title: "Not Found",
    pageClass: "auth-page"
  });
});

app.use((err, req, res, next) => {
  console.error(err);
  if (res.headersSent) {
    return next(err);
  }
  req.session.error = "Something went wrong. Please try again.";
  return res.status(500).redirect("/login");
});

app.listen(PORT, () => {
  console.log(`THE SECRET CLOUD is running at http://localhost:${PORT}`);
});
