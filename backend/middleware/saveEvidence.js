// Stores proof-of-creation and dispute evidence files in Files/evidence/
const fs = require("fs");
const path = require("path");
const multer = require("multer");

const dir = path.join(__dirname, "..", "Files", "evidence");
fs.mkdirSync(dir, { recursive: true });

const ALLOWED = /^(image\/|application\/pdf$|application\/zip$|application\/x-zip-compressed$|image\/vnd\.adobe\.photoshop$|application\/octet-stream$)/;

const uploadEvidence = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, dir),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, "");
      cb(null, `evidence-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
    },
  }),
  limits: { fileSize: 25 * 1024 * 1024, files: 5 },
  fileFilter: (req, file, cb) => cb(null, ALLOWED.test(file.mimetype)),
});

/** [{ name, url }] for saved files */
const describeFiles = (files = []) =>
  files.map((f) => ({ name: f.originalname, file: f.filename, url: `/Files/evidence/${f.filename}` }));

module.exports = { uploadEvidence, describeFiles };
