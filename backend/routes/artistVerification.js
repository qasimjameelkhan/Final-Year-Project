const express = require("express");
const { isAuthenticatedUser } = require("../middleware/auth");
const { authorizeAdmin } = require("../middleware/admin");
const c = require("../controllers/artistVerificationController");

const router = express.Router();

router.get("/artist/verification", isAuthenticatedUser, c.myVerification);
router.post("/artist/verification/recheck", isAuthenticatedUser, c.recheck);
router.post("/artist/verification/social", isAuthenticatedUser, c.socialCode);
router.get("/artist/instagram/connect", isAuthenticatedUser, c.instagramConnect);
router.get("/artist/instagram/callback", c.instagramCallback);
router.get("/artists/:id/trust", c.publicTrust);

router.get("/admin/artist-verifications", isAuthenticatedUser, authorizeAdmin, c.adminList);
router.post("/admin/artist-verifications/:id", isAuthenticatedUser, authorizeAdmin, c.adminDecide);

module.exports = router;
