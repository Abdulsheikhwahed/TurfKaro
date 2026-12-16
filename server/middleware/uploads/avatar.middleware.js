import multer from "multer";

const ALLOWED = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED.has(file.mimetype)) {
      return cb(
        new Error("Only image uploads are allowed (JPEG, PNG, WebP, AVIF).")
      );
    }
    cb(null, true);
  },
});

// multer errors are returned as JSON instead of bubbling to Express' default
// HTML error handler.
export const uploadAvatar = (req, res, next) => {
  upload.single("avatar")(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      const message =
        err.code === "LIMIT_FILE_SIZE"
          ? "Image must be 5 MB or smaller."
          : err.message;
      return res.status(400).json({ success: false, message });
    }
    return res
      .status(400)
      .json({ success: false, message: err.message || "Upload failed" });
  });
};

export default uploadAvatar;
