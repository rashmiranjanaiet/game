const fs = require("fs");
const path = require("path");
const multer = require("multer");

const profileUploadDir = path.join(__dirname, "..", "..", "uploads", "profile");

if (!fs.existsSync(profileUploadDir)) {
  fs.mkdirSync(profileUploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, profileUploadDir);
  },
  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const safeBase = path
      .basename(file.originalname, extension)
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "-")
      .slice(0, 24);
    cb(null, `${Date.now()}-${safeBase}${extension}`);
  }
});

const allowedMimeTypes = ["image/jpeg", "image/png", "image/webp"];

const uploadProfilePhoto = multer({
  storage,
  limits: {
    fileSize: 2 * 1024 * 1024
  },
  fileFilter: (req, file, cb) => {
    if (!allowedMimeTypes.includes(file.mimetype)) {
      cb(new Error("Only JPG, PNG, or WEBP images are allowed."));
      return;
    }
    cb(null, true);
  }
}).single("profilePhoto");

module.exports = { uploadProfilePhoto };
