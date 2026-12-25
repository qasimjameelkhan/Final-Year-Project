const express = require("express");
const os = require("os");
const multer = require("multer");
const { isAuthenticatedUser } = require("../middleware/auth");
const {
  getArtCertificate,
  verifyArtwork,
  retryRegistration,
} = require("../controllers/blockchainController");

// Images checked on the verify page are stored temporarily and deleted right after.
const uploadTemp = multer({
  dest: os.tmpdir(),
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, file.mimetype.startsWith("image/")),
});

const router = express.Router();

router.route("/arts/certificate/:id").get(getArtCertificate);
router.route("/arts/verify").post(uploadTemp.single("file"), verifyArtwork);
router.route("/admin/arts/:id/register-chain").post(isAuthenticatedUser, retryRegistration);

module.exports = router;
