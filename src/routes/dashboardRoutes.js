const fs = require("fs");
const path = require("path");
const express = require("express");

const { ensureAuth } = require("../middleware/auth");
const { uploadProfilePhoto } = require("../middleware/upload");
const User = require("../models/User");
const Note = require("../models/Note");

const router = express.Router();

function toAbsolutePathFromPublic(relativePath = "") {
  return path.join(__dirname, "..", "..", relativePath.replace(/^\/+/, ""));
}

function removeFileIfExists(filePath) {
  if (!filePath) {
    return;
  }
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
}

router.get("/dashboard", ensureAuth, async (req, res) => {
  try {
    const user = await User.findById(req.session.user.id).lean();

    if (!user) {
      req.session.destroy(() => {});
      return res.redirect("/login");
    }

    const notes = await Note.find({ user: user._id }).sort({ createdAt: -1 }).lean();

    req.session.user.name = user.name;
    req.session.user.email = user.email;
    req.session.user.profilePhoto = user.profilePhoto || "";

    return res.render("dashboard", {
      title: "Dashboard",
      pageClass: "dashboard-page",
      user,
      notes
    });
  } catch (error) {
    console.error(error);
    req.session.error = "Could not load dashboard.";
    return res.redirect("/login");
  }
});

router.post("/notes", ensureAuth, async (req, res) => {
  try {
    const content = (req.body.noteContent || "").trim();

    if (!content) {
      req.session.error = "Please write something before saving.";
      return res.redirect("/dashboard");
    }

    if (content.length > 2000) {
      req.session.error = "Note is too long. Max 2000 characters.";
      return res.redirect("/dashboard");
    }

    await Note.create({
      user: req.session.user.id,
      content
    });

    req.session.success = "Note saved.";
    return res.redirect("/dashboard");
  } catch (error) {
    console.error(error);
    req.session.error = "Could not save note.";
    return res.redirect("/dashboard");
  }
});

router.post("/notes/:id/delete", ensureAuth, async (req, res) => {
  try {
    const result = await Note.findOneAndDelete({
      _id: req.params.id,
      user: req.session.user.id
    });

    if (!result) {
      req.session.error = "Note not found.";
      return res.redirect("/dashboard");
    }

    req.session.success = "Note deleted.";
    return res.redirect("/dashboard");
  } catch (error) {
    console.error(error);
    req.session.error = "Could not delete note.";
    return res.redirect("/dashboard");
  }
});

router.post("/profile/photo", ensureAuth, (req, res) => {
  uploadProfilePhoto(req, res, async (uploadError) => {
    try {
      if (uploadError) {
        req.session.error = uploadError.message;
        return res.redirect("/dashboard");
      }

      if (!req.file) {
        req.session.error = "Please select a photo.";
        return res.redirect("/dashboard");
      }

      const user = await User.findById(req.session.user.id);
      if (!user) {
        removeFileIfExists(req.file.path);
        req.session.error = "User not found.";
        return res.redirect("/login");
      }

      const oldPhoto = user.profilePhoto || "";
      user.profilePhoto = `/uploads/profile/${req.file.filename}`;
      await user.save();

      req.session.user.profilePhoto = user.profilePhoto;

      if (oldPhoto) {
        removeFileIfExists(toAbsolutePathFromPublic(oldPhoto));
      }

      req.session.success = "Profile photo updated.";
      return res.redirect("/dashboard");
    } catch (error) {
      if (req.file) {
        removeFileIfExists(req.file.path);
      }
      console.error(error);
      req.session.error = "Could not update profile photo.";
      return res.redirect("/dashboard");
    }
  });
});

module.exports = router;
