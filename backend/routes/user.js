const express = require("express");
const { isAuthenticatedUser } = require("../middleware/auth");
const {
  getAllArtists,
  getUpdateStatus,
  getUserProfile,
  updateUserProfile,
  getAllPublicArtists,
  getAllBuyers,
  getUserProfileForMessageService,
} = require("../controllers/usersController");
const { uploadImage } = require("../middleware/saveImage");
const { authorizeAdmin } = require("../middleware/admin");

const router = express.Router();

router.route("/getallArtists").get(isAuthenticatedUser, authorizeAdmin, getAllArtists);
router.route("/getallBuyers").get(isAuthenticatedUser, authorizeAdmin, getAllBuyers);
router.route("/update-artists").post(isAuthenticatedUser, authorizeAdmin, getUpdateStatus);
router.route("/user/getUserProfile").get(isAuthenticatedUser, getUserProfile);
router
  .route("/user/updateUserProfile")
  .put(isAuthenticatedUser, uploadImage.single("file"), updateUserProfile);
router.route("/user/getAllPublicArtists").get(getAllPublicArtists);

router
  .route("/user-profile-for-message-service/:id")
  .get(getUserProfileForMessageService);

module.exports = router;
