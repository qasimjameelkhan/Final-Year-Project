const express = require("express");
const { isAuthenticatedUser } = require("../middleware/auth");
const { authorizeAdmin } = require("../middleware/admin");
const { uploadEvidence } = require("../middleware/saveEvidence");
const c = require("../controllers/protectionController");

const router = express.Router();

// Artist
router.route("/art/:id/proof").post(isAuthenticatedUser, uploadEvidence.array("files", 5), c.uploadProof);
router.route("/wallet/earnings").get(isAuthenticatedUser, c.myEarnings);

// Authorship claims
router.route("/disputes").post(isAuthenticatedUser, uploadEvidence.array("files", 5), c.createDispute);
router.route("/disputes/mine").get(isAuthenticatedUser, c.myDisputes);
router
  .route("/disputes/:id/respond")
  .post(isAuthenticatedUser, uploadEvidence.array("files", 5), c.respondDispute);

// Admin
router.route("/admin/reviews").get(isAuthenticatedUser, authorizeAdmin, c.getReviewQueue);
router.route("/admin/reviews/:id").post(isAuthenticatedUser, authorizeAdmin, c.decideReview);
router.route("/admin/disputes").get(isAuthenticatedUser, authorizeAdmin, c.adminDisputes);
router.route("/admin/disputes/:id/resolve").post(isAuthenticatedUser, authorizeAdmin, c.adminResolveDispute);

module.exports = router;
