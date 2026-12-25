const express = require("express");
const catchAsyncError = require("../middleware/catchAsyncError");
const errorHandler = require("../utils/errorHandler");
const { optionalAuth } = require("../middleware/optionalAuth");
const { recommendForUser, similarArts } = require("../utils/recommender");

const router = express.Router();
const withUrls = (art) => ({
  ...art,
  imageUrl: art.image ? `${process.env.API_URL || ""}/Arts/${String(art.image).replace(/["\\]/g, "")}` : null,
  user: art.user && {
    userid: art.user.userid,
    username: art.user.username,
    trustLevel: art.user.trustLevel,
    profileImage: art.user.images ? `${process.env.API_URL || ""}/Images/${JSON.parse(art.user.images)}` : null,
  },
});

// GET /api/v1/recommendations/for-you  (personalised when logged in, trending otherwise)
router.get(
  "/recommendations/for-you",
  optionalAuth,
  catchAsyncError(async (req, res, next) => {
    try {
      const k = Math.min(24, parseInt(req.query.limit) || 8);
      const { personalized, items } = await recommendForUser(req.user?.userid, k);
      res.status(200).json({ success: true, personalized, arts: items.map(withUrls) });
    } catch (err) {
      return next(new errorHandler(err.message, 500));
    }
  })
);

// GET /api/v1/arts/:id/similar
router.get(
  "/arts/:id/similar",
  catchAsyncError(async (req, res, next) => {
    try {
      const k = Math.min(24, parseInt(req.query.limit) || 6);
      const arts = await similarArts(parseInt(req.params.id), k);
      res.status(200).json({ success: true, arts: arts.map(withUrls) });
    } catch (err) {
      return next(new errorHandler(err.message, 500));
    }
  })
);

module.exports = router;
