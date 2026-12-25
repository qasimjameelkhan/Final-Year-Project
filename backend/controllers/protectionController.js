// Copy reviews, proof of creation, authorship claims and held earnings.
const errorHandler = require("../utils/errorHandler.js");
const catchAsyncError = require("../middleware/catchAsyncError.js");
const { PrismaClient, artStatus } = require("@prisma/client");
const { describeFiles } = require("../middleware/saveEvidence");
const { goLive, addStrike, safeEmail } = require("../utils/artReview");
const { openDispute, respondToDispute, resolveDispute, DisputeError } = require("../utils/disputes");
const { getHoldsForSeller, holdDays } = require("../utils/earnings");

const prisma = new PrismaClient();
const artUrl = (image) => (image ? `${process.env.API_URL || ""}/Arts/${String(image).replace(/["\\]/g, "")}` : null);
const fail = (next, err) =>
  next(new errorHandler(err.message, err instanceof DisputeError ? err.status : 500));

const parseLinks = (raw) => {
  let list = raw;
  if (typeof raw === "string") {
    try {
      list = JSON.parse(raw);
    } catch {
      list = raw.split(/\s+/);
    }
  }
  return (Array.isArray(list) ? list : [])
    .map((l) => String(l).trim())
    .filter((l) => /^https?:\/\/\S+$/i.test(l))
    .slice(0, 10);
};

// ---------- Artist: proof of creation ----------

// POST /api/v1/art/:id/proof   (multipart "files", up to 5; optional "links", "note")
const uploadProof = catchAsyncError(async (req, res, next) => {
  try {
    const art = await prisma.arts.findUnique({ where: { id: parseInt(req.params.id) } });
    if (!art || art.userId !== req.user.userid) return next(new errorHandler("Art not found", 404));
    if (art.status !== artStatus.UNDER_REVIEW) {
      return next(new errorHandler("Proof is only needed while an artwork is under review", 400));
    }
    const newFiles = describeFiles(req.files);
    const links = parseLinks(req.body.links);
    if (!newFiles.length && !links.length) return next(new errorHandler("Add at least one file or link", 400));

    const existing = art.proofFiles || { files: [], links: [], notes: [] };
    const proofFiles = {
      files: [...(existing.files || []), ...newFiles],
      links: [...(existing.links || []), ...links],
      notes: [...(existing.notes || []), ...(req.body.note ? [String(req.body.note).slice(0, 1000)] : [])],
    };
    const updated = await prisma.arts.update({ where: { id: art.id }, data: { proofFiles } });
    res.status(200).json({ success: true, art: updated });
  } catch (err) {
    return fail(next, err);
  }
});

// ---------- Admin: review queue ----------

// GET /api/v1/admin/reviews
const getReviewQueue = catchAsyncError(async (req, res, next) => {
  try {
    const arts = await prisma.arts.findMany({
      where: { status: artStatus.UNDER_REVIEW },
      orderBy: { createdAt: "asc" },
      include: { user: { select: { userid: true, username: true, email: true, strikes: true } } },
    });
    const matchedIds = arts.map((a) => a.matchedArtId).filter(Boolean);
    const matched = await prisma.arts.findMany({
      where: { id: { in: matchedIds } },
      include: { user: { select: { userid: true, username: true } } },
    });
    const byId = Object.fromEntries(matched.map((m) => [m.id, m]));
    res.status(200).json({
      success: true,
      reviews: arts.map((a) => ({
        ...a,
        imageUrl: artUrl(a.image),
        matchedArt: a.matchedArtId && byId[a.matchedArtId]
          ? { ...byId[a.matchedArtId], imageUrl: artUrl(byId[a.matchedArtId].image) }
          : null,
      })),
    });
  } catch (err) {
    return fail(next, err);
  }
});

// POST /api/v1/admin/reviews/:id   { decision: "APPROVE" | "REJECT", strike?: boolean, note?: string }
const decideReview = catchAsyncError(async (req, res, next) => {
  try {
    const { decision, strike, note } = req.body;
    const art = await prisma.arts.findUnique({ where: { id: parseInt(req.params.id) }, include: { user: true } });
    if (!art || art.status !== artStatus.UNDER_REVIEW) return next(new errorHandler("Nothing to review", 404));

    if (decision === "APPROVE") {
      await goLive(art, {});
      await safeEmail({
        email: art.user.email,
        subject: "Art Approved",
        payload: `Dear ${art.user.username},\n\nThanks for your proof. "${art.title}" is approved and registered as your original work.\n\nRegards,\nArtistryHub Team`,
      });
    } else if (decision === "REJECT") {
      await prisma.arts.update({ where: { id: art.id }, data: { status: artStatus.REJECTED } });
      if (strike) await addStrike(art.userId, `"${art.title}" was not your original work`);
      await safeEmail({
        email: art.user.email,
        subject: "Your artwork was not approved",
        payload: `Dear ${art.user.username},\n\n"${art.title}" was not approved after review.${note ? `\n\nModerator note: ${note}` : ""}\n\nRegards,\nArtistryHub Team`,
      });
    } else {
      return next(new errorHandler("Decision must be APPROVE or REJECT", 400));
    }
    res.status(200).json({ success: true });
  } catch (err) {
    return fail(next, err);
  }
});

// ---------- Authorship claims ----------

// POST /api/v1/disputes   (multipart: claimedArtId, claimantArtId?, message, links?, files[])
const createDispute = catchAsyncError(async (req, res, next) => {
  try {
    const dispute = await openDispute({
      claimantId: req.user.userid,
      claimedArtId: parseInt(req.body.claimedArtId),
      claimantArtId: req.body.claimantArtId ? parseInt(req.body.claimantArtId) : null,
      message: req.body.message,
      links: parseLinks(req.body.links),
      evidence: describeFiles(req.files),
    });
    res.status(201).json({ success: true, dispute });
  } catch (err) {
    return fail(next, err);
  }
});

// POST /api/v1/disputes/:id/respond   (multipart: response, files[])
const respondDispute = catchAsyncError(async (req, res, next) => {
  try {
    const dispute = await respondToDispute({
      disputeId: parseInt(req.params.id),
      userId: req.user.userid,
      response: req.body.response,
      evidence: describeFiles(req.files),
    });
    res.status(200).json({ success: true, dispute });
  } catch (err) {
    return fail(next, err);
  }
});

const disputeInclude = {
  claimant: { select: { userid: true, username: true } },
  claimedArt: { include: { user: { select: { userid: true, username: true } } } },
  claimantArt: true,
};
const withImages = (d) => ({
  ...d,
  claimedArt: d.claimedArt && { ...d.claimedArt, imageUrl: artUrl(d.claimedArt.image) },
  claimantArt: d.claimantArt && { ...d.claimantArt, imageUrl: artUrl(d.claimantArt.image) },
});

// GET /api/v1/disputes/mine   (claims I filed + claims against my artworks)
const myDisputes = catchAsyncError(async (req, res, next) => {
  try {
    const userId = req.user.userid;
    const [filed, against] = await Promise.all([
      prisma.dispute.findMany({ where: { claimantId: userId }, include: disputeInclude, orderBy: { createdAt: "desc" } }),
      prisma.dispute.findMany({
        where: { claimedArt: { userId } },
        include: disputeInclude,
        orderBy: { createdAt: "desc" },
      }),
    ]);
    res.status(200).json({ success: true, filed: filed.map(withImages), against: against.map(withImages) });
  } catch (err) {
    return fail(next, err);
  }
});

// GET /api/v1/admin/disputes?status=OPEN
const adminDisputes = catchAsyncError(async (req, res, next) => {
  try {
    const status = req.query.status || "OPEN";
    const disputes = await prisma.dispute.findMany({
      where: status === "ALL" ? {} : { status },
      include: disputeInclude,
      orderBy: { createdAt: "asc" },
    });
    res.status(200).json({ success: true, disputes: disputes.map(withImages) });
  } catch (err) {
    return fail(next, err);
  }
});

// POST /api/v1/admin/disputes/:id/resolve   { decision: "UPHOLD" | "DISMISS", note?, strikeClaimant? }
const adminResolveDispute = catchAsyncError(async (req, res, next) => {
  try {
    const result = await resolveDispute({
      disputeId: parseInt(req.params.id),
      decision: req.body.decision,
      adminNote: req.body.note || null,
      strikeClaimant: !!req.body.strikeClaimant,
    });
    res.status(200).json({ success: true, ...result });
  } catch (err) {
    return fail(next, err);
  }
});

// ---------- Held earnings ----------

// GET /api/v1/wallet/earnings
const myEarnings = catchAsyncError(async (req, res, next) => {
  try {
    const holds = await getHoldsForSeller(req.user.userid);
    const pending = holds.filter((h) => h.status === "HELD").reduce((s, h) => s + h.amount, 0);
    res.status(200).json({ success: true, holdDays: holdDays(), pending, holds });
  } catch (err) {
    return fail(next, err);
  }
});

module.exports = {
  uploadProof,
  getReviewQueue,
  decideReview,
  createDispute,
  respondDispute,
  myDisputes,
  adminDisputes,
  adminResolveDispute,
  myEarnings,
};
