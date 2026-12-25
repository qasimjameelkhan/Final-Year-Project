const errorHandler = require("../utils/errorHandler.js");
const catchAsyncError = require("../middleware/catchAsyncError.js");
const { PrismaClient, userType } = require("@prisma/client");
const v = require("../utils/artistVerification");
const { safeEmail } = require("../utils/artReview");

const prisma = new PrismaClient();
const siteUrl = () => (process.env.FRONTEND_URL || "http://localhost:3000").replace(/\/$/, "");
const fileUrl = (rel) => `${process.env.API_URL || ""}/Files/${rel}`;

/** Report trimmed for display (no fingerprints) */
const describeReport = (report) =>
  report && {
    checkedAt: report.checkedAt,
    imageCount: report.imageCount || 0,
    webChecked: !!report.webChecked,
    flags: report.flags || [],
    images: (report.images || []).map((i) => ({
      url: fileUrl(i.file),
      matches: i.matches,
      foundOnline: !!i.web?.found && i.web.foreignPages > 0,
      pages: (i.web?.pages || []).slice(0, 5),
      onOwnInstagram: i.onOwnInstagram,
    })),
    instagram: report.instagram && {
      username: report.instagram.username,
      postsChecked: report.instagram.hashes?.length || 0,
    },
  };

// GET /api/v1/artist/verification
const myVerification = catchAsyncError(async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { userid: req.user.userid } });
    if (user.type !== userType.ARTIST) return next(new errorHandler("Only artists are verified", 400));
    const trust = await v.computeTrust(user.userid);
    res.status(200).json({
      success: true,
      verification: {
        status: user.verificationStatus || "PENDING",
        isVerifiedArtist: user.isVerifiedArtist,
        trust,
        weeklyUploadLimit: v.weeklyUploadLimit(trust.level),
        report: describeReport(user.verificationReport),
        instagram: { available: v.instagramConfigured(), username: user.instagramUsername, matches: user.instagramMatches },
        social: { url: user.socialProfileUrl, code: user.socialCode, verifiedAt: user.socialVerifiedAt },
      },
    });
  } catch (err) {
    return next(new errorHandler(err.message, 500));
  }
});

// POST /api/v1/artist/verification/recheck   (at most every 10 minutes)
const recheck = catchAsyncError(async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { userid: req.user.userid } });
    const last = user.verificationReport?.checkedAt ? new Date(user.verificationReport.checkedAt) : null;
    if (last && Date.now() - last.getTime() < 10 * 60 * 1000) {
      return next(new errorHandler("Please wait a few minutes before checking again", 429));
    }
    const result = await v.verifyArtist(user.userid, { force: user.verificationStatus === "NEEDS_REVIEW" });
    res.status(200).json({ success: true, result });
  } catch (err) {
    return next(new errorHandler(err.message, 500));
  }
});

// GET /api/v1/artist/instagram/connect  -> { url }
const instagramConnect = catchAsyncError(async (req, res, next) => {
  try {
    res.status(200).json({ success: true, url: v.instagramAuthUrl(req.user.userid) });
  } catch (err) {
    return next(new errorHandler(err.message, 400));
  }
});

// GET /api/v1/artist/instagram/callback?code=&state=   (Instagram redirects here)
const instagramCallback = async (req, res) => {
  const back = `${siteUrl()}/artist-dashboard`;
  if (req.query.error || !req.query.code) {
    return res.redirect(`${back}?instagram=cancelled`);
  }
  try {
    const r = await v.linkInstagram(String(req.query.code), String(req.query.state || ""));
    return res.redirect(`${back}?instagram=linked&ig=${encodeURIComponent(r.username)}`);
  } catch (err) {
    console.error("[instagram]", err.message);
    return res.redirect(`${back}?instagram=error&message=${encodeURIComponent(err.message.slice(0, 150))}`);
  }
};

// POST /api/v1/artist/verification/social  { url }  -> code to put in the bio
const socialCode = catchAsyncError(async (req, res, next) => {
  try {
    const code = await v.requestSocialCode(req.user.userid, req.body.url);
    res.status(200).json({ success: true, code });
  } catch (err) {
    return next(new errorHandler(err.message, 400));
  }
});

// GET /api/v1/artists/:id/trust   (public badge info)
const publicTrust = catchAsyncError(async (req, res, next) => {
  try {
    const u = await prisma.user.findUnique({
      where: { userid: parseInt(req.params.id) },
      select: { userid: true, username: true, type: true, trustScore: true, trustLevel: true, instagramUsername: true, socialProfileUrl: true, socialVerifiedAt: true, createdAt: true, isVerifiedArtist: true },
    });
    if (!u || u.type !== userType.ARTIST) return next(new errorHandler("Artist not found", 404));
    const sales = await prisma.order.count({ where: { art: { userId: u.userid }, status: { not: "refunded" } } });
    res.status(200).json({
      success: true,
      trust: {
        level: u.trustLevel || "NEW",
        score: u.trustScore,
        instagram: u.instagramUsername,
        socialProfile: u.socialVerifiedAt ? u.socialProfileUrl : null,
        memberSince: u.createdAt,
        sales,
      },
    });
  } catch (err) {
    return next(new errorHandler(err.message, 500));
  }
});

// ---------- Admin ----------

// GET /api/v1/admin/artist-verifications?status=NEEDS_REVIEW|ALL
const adminList = catchAsyncError(async (req, res, next) => {
  try {
    const status = req.query.status || "NEEDS_REVIEW";
    const where = { type: userType.ARTIST };
    if (status === "SOCIAL") Object.assign(where, { socialCode: { not: null }, socialVerifiedAt: null });
    else if (status !== "ALL") where.verificationStatus = status;
    const users = await prisma.user.findMany({ where, orderBy: { createdAt: "asc" } });
    res.status(200).json({
      success: true,
      artists: users.map((u) => ({
        userid: u.userid,
        username: u.username,
        email: u.email,
        createdAt: u.createdAt,
        status: u.verificationStatus || "PENDING",
        isVerifiedArtist: u.isVerifiedArtist,
        trustScore: u.trustScore,
        trustLevel: u.trustLevel,
        strikes: u.strikes,
        portfolioUrl: u.files ? `${process.env.API_URL || ""}/Files/${String(u.files).replace(/["\\]/g, "")}` : null,
        instagramUsername: u.instagramUsername,
        instagramMatches: u.instagramMatches,
        social: { url: u.socialProfileUrl, code: u.socialCode, verifiedAt: u.socialVerifiedAt },
        report: describeReport(u.verificationReport),
      })),
    });
  } catch (err) {
    return next(new errorHandler(err.message, 500));
  }
});

const running = new Set(); // artists whose checks are in progress

// POST /api/v1/admin/artist-verifications/:id  { decision: APPROVE|REJECT|CONFIRM_SOCIAL|RECHECK, note? }
const adminDecide = catchAsyncError(async (req, res, next) => {
  try {
    const id = parseInt(req.params.id);
    const { decision, note } = req.body;
    const user = await prisma.user.findUnique({ where: { userid: id } });
    if (!user || user.type !== userType.ARTIST) return next(new errorHandler("Artist not found", 404));

    if (decision === "APPROVE") {
      await prisma.user.update({
        where: { userid: id },
        data: { verificationStatus: "APPROVED", isVerifiedArtist: true, verifiedAt: new Date() },
      });
      await safeEmail({
        email: user.email,
        subject: "Your artist account is approved",
        payload: `Dear ${user.username},\n\nA moderator reviewed your portfolio and approved your artist account.${note ? `\n\nNote: ${note}` : ""}\n\n${siteUrl()}/artist-dashboard\n\nRegards,\nArtistryHub Team`,
      });
    } else if (decision === "REJECT") {
      await prisma.user.update({
        where: { userid: id },
        data: { verificationStatus: "REJECTED", isVerifiedArtist: false },
      });
      await safeEmail({
        email: user.email,
        subject: "Your artist application was not approved",
        payload: `Dear ${user.username},\n\nWe couldn't confirm that the work in your portfolio is yours, so your artist account was not approved.${note ? `\n\nModerator note: ${note}` : ""}\n\nRegards,\nArtistryHub Team`,
      });
    } else if (decision === "CONFIRM_SOCIAL") {
      if (!user.socialCode) return next(new errorHandler("This artist hasn't requested a bio code", 400));
      await prisma.user.update({ where: { userid: id }, data: { socialVerifiedAt: new Date() } });
    } else if (decision === "RECHECK") {
      // The checks can take a minute (PDF reading, image comparison, web search),
      // so run them in the background and answer straight away.
      if (running.has(id)) {
        return res.status(202).json({ success: true, started: false, message: "Checks are already running for this artist" });
      }
      running.add(id);
      await prisma.user.update({ where: { userid: id }, data: { verificationStatus: "PENDING" } });
      v.verifyArtist(id, { force: true })
        .then(() => console.log(`[verification] re-check finished for user ${id}`))
        .catch((e) => console.error(`[verification] re-check failed for user ${id}: ${e.message}`))
        .finally(() => running.delete(id));
      return res.status(202).json({ success: true, started: true, message: "Checks started. Refresh in a minute to see the result." });
    } else {
      return next(new errorHandler("Unknown decision", 400));
    }
    const trust = await v.refreshTrust(id);
    res.status(200).json({ success: true, trust });
  } catch (err) {
    return next(new errorHandler(err.message, 500));
  }
});

module.exports = { myVerification, recheck, instagramConnect, instagramCallback, socialCode, publicTrust, adminList, adminDecide };