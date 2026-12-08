import multer from "multer";

const ALLOWED = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

const storage = multer.diskStorage({
  filename: (req, file, cb) => {
    const safe = String(file.originalname || "photo").replace(/[^\w.\-]+/g, "_");
    const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    cb(null, `${unique}-${safe}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024, files: 12 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED.has(file.mimetype)) {
      return cb(new Error("Only image uploads are allowed (JPEG, PNG, WebP, GIF, AVIF)."));
    }
    cb(null, true);
  },
});

export default upload;
