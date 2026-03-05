const crypto = require("crypto");
const fs = require("fs");
const express = require("express");
const bcrypt = require("bcryptjs");

const User = require("../models/User");
const { ensureGuest } = require("../middleware/auth");
const { uploadProfilePhoto } = require("../middleware/upload");
const { sendPasswordResetEmail } = require("../services/emailService");

const router = express.Router();

function normalizeEmail(email = "") {
  return email.trim().toLowerCase();
}

function isGmail(email = "") {
  return /^[a-zA-Z0-9._%+-]+@gmail\.com$/.test(email);
}

function removeFileIfExists(filePath) {
  if (!filePath) {
    return;
  }
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
}

router.get("/login", ensureGuest, (req, res) => {
  return res.render("login", {
    title: "Login",
    pageClass: "auth-page"
  });
});

router.get("/register", ensureGuest, (req, res) => {
  return res.render("register", {
    title: "Register",
    pageClass: "auth-page"
  });
});

router.get("/forgot-password", ensureGuest, (req, res) => {
  return res.render("forgot-password", {
    title: "Forgot Password",
    pageClass: "auth-page"
  });
});

router.post("/register", ensureGuest, (req, res) => {
  uploadProfilePhoto(req, res, async (uploadError) => {
    try {
      if (uploadError) {
        req.session.error = uploadError.message;
        return res.redirect("/register");
      }

      const name = (req.body.name || "").trim();
      const email = normalizeEmail(req.body.email);
      const password = (req.body.password || "").trim();

      if (!name || !email || !password) {
        if (req.file) {
          removeFileIfExists(req.file.path);
        }
        req.session.error = "Name, Gmail, and password are required.";
        return res.redirect("/register");
      }

      if (!isGmail(email)) {
        if (req.file) {
          removeFileIfExists(req.file.path);
        }
        req.session.error = "Please use a valid Gmail address.";
        return res.redirect("/register");
      }

      if (password.length < 6) {
        if (req.file) {
          removeFileIfExists(req.file.path);
        }
        req.session.error = "Password must be at least 6 characters.";
        return res.redirect("/register");
      }

      const existingUser = await User.findOne({ email });
      if (existingUser) {
        if (req.file) {
          removeFileIfExists(req.file.path);
        }
        req.session.error = "This Gmail is already registered.";
        return res.redirect("/register");
      }

      const hashedPassword = await bcrypt.hash(password, 12);
      const profilePhoto = req.file ? `/uploads/profile/${req.file.filename}` : "";

      await User.create({
        name,
        email,
        password: hashedPassword,
        profilePhoto
      });

      req.session.success = "Registration successful. Please log in.";
      return res.redirect("/login");
    } catch (error) {
      if (req.file) {
        removeFileIfExists(req.file.path);
      }
      console.error(error);
      req.session.error = "Could not create account. Try again.";
      return res.redirect("/register");
    }
  });
});

router.post("/login", ensureGuest, async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const password = (req.body.password || "").trim();

    if (!email || !password) {
      req.session.error = "Email and password are required.";
      return res.redirect("/login");
    }

    const user = await User.findOne({ email });
    if (!user) {
      req.session.error = "Invalid credentials.";
      return res.redirect("/login");
    }

    const passwordMatches = await bcrypt.compare(password, user.password);
    if (!passwordMatches) {
      req.session.error = "Invalid credentials.";
      return res.redirect("/login");
    }

    req.session.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      profilePhoto: user.profilePhoto || ""
    };

    return res.redirect("/dashboard");
  } catch (error) {
    console.error(error);
    req.session.error = "Login failed. Please try again.";
    return res.redirect("/login");
  }
});

router.post("/logout", (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("secret_cloud_sid");
    return res.redirect("/login");
  });
});

router.post("/forgot-password", ensureGuest, async (req, res) => {
  const email = normalizeEmail(req.body.email);
  const defaultMessage = "If this Gmail exists, a reset link has been sent.";

  try {
    if (!email || !isGmail(email)) {
      req.session.error = "Enter a valid Gmail address.";
      return res.redirect("/forgot-password");
    }

    const user = await User.findOne({ email });
    if (!user) {
      req.session.success = defaultMessage;
      return res.redirect("/forgot-password");
    }

    const resetToken = crypto.randomBytes(32).toString("hex");
    const resetTokenHash = crypto.createHash("sha256").update(resetToken).digest("hex");

    user.resetPasswordToken = resetTokenHash;
    user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000);
    await user.save();

    const baseUrl = process.env.BASE_URL || "http://localhost:3000";
    const resetLink = `${baseUrl}/reset-password/${resetToken}`;

    await sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      resetLink
    });

    req.session.success = defaultMessage;
    return res.redirect("/forgot-password");
  } catch (error) {
    console.error(error);
    req.session.error = "Could not send reset email. Check SMTP configuration.";
    return res.redirect("/forgot-password");
  }
});

router.get("/reset-password/:token", ensureGuest, async (req, res) => {
  try {
    const token = req.params.token;
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

    const user = await User.findOne({
      resetPasswordToken: tokenHash,
      resetPasswordExpires: { $gt: new Date() }
    });

    return res.render("reset-password", {
      title: "Reset Password",
      pageClass: "auth-page",
      token,
      tokenValid: Boolean(user)
    });
  } catch (error) {
    console.error(error);
    return res.render("reset-password", {
      title: "Reset Password",
      pageClass: "auth-page",
      token: "",
      tokenValid: false
    });
  }
});

router.post("/reset-password/:token", ensureGuest, async (req, res) => {
  try {
    const token = req.params.token;
    const password = (req.body.password || "").trim();
    const confirmPassword = (req.body.confirmPassword || "").trim();

    if (password.length < 6) {
      req.session.error = "New password must be at least 6 characters.";
      return res.redirect(`/reset-password/${token}`);
    }

    if (password !== confirmPassword) {
      req.session.error = "Passwords do not match.";
      return res.redirect(`/reset-password/${token}`);
    }

    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

    const user = await User.findOne({
      resetPasswordToken: tokenHash,
      resetPasswordExpires: { $gt: new Date() }
    });

    if (!user) {
      req.session.error = "Reset link is invalid or expired.";
      return res.redirect("/forgot-password");
    }

    user.password = await bcrypt.hash(password, 12);
    user.resetPasswordToken = "";
    user.resetPasswordExpires = null;
    await user.save();

    req.session.success = "Password updated. You can now log in.";
    return res.redirect("/login");
  } catch (error) {
    console.error(error);
    req.session.error = "Could not reset password. Please try again.";
    return res.redirect("/forgot-password");
  }
});

module.exports = router;
