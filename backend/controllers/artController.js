const errorHandler = require("../utils/errorHandler.js");
const catchAsyncError = require("../middleware/catchAsyncError.js");
const { PrismaClient, artStatus } = require("@prisma/client");
const fs = require("fs");
const path = require("path");
const { runCheckArts } = require("../cron/duplicateChecks.js");
const { uploadBlockReason, findOwnDuplicate } = require("../utils/artReview");

const duplicateMessage = (art) =>
  `You've already uploaded this artwork as "${art.title}". Edit that listing instead of uploading it again.`;
const { similarArts, trackInteraction } = require("../utils/recommender");
const { safeUser, PUBLIC_USER_SELECT } = require("../utils/safeUser");

const PUBLIC_USER_FIELDS = PUBLIC_USER_SELECT;

const prisma = new PrismaClient();

// Create Art
const createArt = catchAsyncError(async (req, res, next) => {
  try {
    const userId = req.user.userid;
    const { title, description, category, price } = req.body;
    if (!req.file) return next(new errorHandler("Please upload an image of your artwork", 400));
    const file = req.file.filename;

    // Strikes: banned or blocked users cannot upload
    const blocked = await uploadBlockReason(userId);
    if (blocked) {
      fs.unlink(req.file.path, () => {});
      return next(new errorHandler(blocked, 403));
    }

    // The same artist can't list the same image twice
    const own = await findOwnDuplicate(userId, req.file.path).catch(() => null);
    if (own) {
      fs.unlink(req.file.path, () => {});
      return next(new errorHandler(duplicateMessage(own), 409));
    }

    const art = await prisma.arts.create({
      data: {
        title,
        description,
        category,
        price: parseFloat(price),
        image: file,
        status: artStatus.DRAFT,
        userId,
      },
    });

    // Run the duplicate check in the background (approves the art and
    // registers it on the blockchain when it passes)
    runCheckArts().catch((e) => console.error("Art check failed:", e.message));

    res.status(201).json({
      success: true,
      message: "Art created successfully.",
      art,
    });
  } catch (error) {
    return next(new errorHandler(error.message, 500));
  }
});

// Update art
const updateArt = catchAsyncError(async (req, res, next) => {
  try {
    const userId = req.user.userid;
    const id = parseInt(req.params.id);
    const { title, description, price, status } = req.body;
    const file = req.file?.filename;

    const existingArt = await prisma.arts.findFirst({
      where: { id, userId },
    });

    if (!existingArt) {
      return next(new errorHandler("Art not found or unauthorized", 404));
    }
    if (existingArt.status === artStatus.SOLD) {
      return next(new errorHandler("Art soled you cannot updateit", 406));
    }
    if ([artStatus.DISPUTED, artStatus.REMOVED].includes(existingArt.status)) {
      if (file) fs.unlink(req.file.path, () => {});
      return next(new errorHandler("This artwork is under an authorship claim and cannot be changed", 409));
    }
    if (file) {
      const blocked = await uploadBlockReason(userId);
      if (blocked) {
        fs.unlink(req.file.path, () => {});
        return next(new errorHandler(blocked, 403));
      }
      const own = await findOwnDuplicate(userId, req.file.path, id).catch(() => null);
      if (own) {
        fs.unlink(req.file.path, () => {});
        return next(new errorHandler(duplicateMessage(own), 409));
      }
    }

    // A new image must be checked again from scratch; text-only edits keep the status
    const imageChanged = !!file;
    const updatedArt = await prisma.arts.update({
      where: { id },
      data: {
        title,
        description,
        price: price ? parseFloat(price) : existingArt.price,
        ...(imageChanged
          ? {
              image: file,
              status: artStatus.DRAFT,
              isApproved: false,
              fileHash: null,
              perceptualHash: null,
              differenceHash: null,
              chainStatus: null,
              chainTxHash: null,
              chainRegisteredAt: null,
              matchedArtId: null,
              matchDistance: null,
              reviewReason: null,
              webMatches: null,
              proofFiles: null,
              isRelisting: false,
            }
          : {}),
      },
    });
    if (imageChanged) runCheckArts().catch((e) => console.error("Art check failed:", e.message));

    res.status(200).json({
      success: true,
      message: "Art updated successfully",
      art: updatedArt,
    });
  } catch (error) {
    return next(new errorHandler(error.message, 500));
  }
});

// Delete art
const deleteArt = catchAsyncError(async (req, res, next) => {
  try {
    const userId = req.user.userid;
    const id = parseInt(req.params.id);

    const existingArt = await prisma.arts.findFirst({
      where: { id, userId },
    });

    if (!existingArt) {
      return next(new errorHandler("Art not found or unauthorized", 404));
    }

    if (existingArt.status === artStatus.SOLD) {
      return next(new errorHandler("Art soled you cannot updateit", 406));
    }
    if ([artStatus.DISPUTED, artStatus.REMOVED].includes(existingArt.status)) {
      return next(new errorHandler("This artwork is under an authorship claim and cannot be deleted", 409));
    }
    const claims = await prisma.dispute.count({
      where: { OR: [{ claimedArtId: id }, { claimantArtId: id }] },
    });
    if (claims > 0) {
      return next(new errorHandler("This artwork is part of an authorship claim and cannot be deleted", 409));
    }

    await prisma.arts.delete({
      where: { id },
    });

    res.status(200).json({
      success: true,
      message: "Art deleted successfully",
    });
  } catch (error) {
    return next(new errorHandler(error.message, 500));
  }
});

// Get all arts for a user
const getAllArts = catchAsyncError(async (req, res, next) => {
  try {
    const userId = req.user.userid;

    const arts = await prisma.arts.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });

    const formatted = arts.map((art) => ({
      ...art,
      imageUrl: art.image ? `${process.env.API_URL}/Arts/${art.image}` : null,
    }));

    res.status(200).json({
      success: true,
      arts: formatted,
    });
  } catch (error) {
    return next(new errorHandler(error.message, 500));
  }
});

// Get all arts for a public
const getAllPublicArts = catchAsyncError(async (req, res, next) => {
  try {
    const arts = await prisma.arts.findMany({
      where: {
        status: {
          in: [artStatus.LIVE, artStatus.SOLD],
        },
      },
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: PUBLIC_USER_SELECT },
      },
    });

    const formatted = arts.map((art) => ({
      ...art,
      imageUrl: art.image ? `${process.env.API_URL}/Arts/${art.image}` : null,
      user: {
        ...art.user,
        profileImage: art.user.images
          ? `${process.env.API_URL}/Images/${JSON.parse(art.user.images)}`
          : null,
      },
    }));

    res.status(200).json({
      success: true,
      arts: formatted,
    });
  } catch (error) {
    return next(new errorHandler(error.message, 500));
  }
});

// Get a single art
const getSinglelArt = catchAsyncError(async (req, res, next) => {
  try {
    const userId = req.user.userid;
    const id = parseInt(req.params.id);

    const art = await prisma.arts.findFirst({
      where: { id, userId },
    });

    if (!art) {
      return next(new errorHandler("Art not found", 404));
    }

    const artWithUrl = {
      ...art,
      imageUrl: art.image ? `${process.env.API_URL}/Arts/${art.image}` : null,
    };

    res.status(200).json({
      success: true,
      art: artWithUrl,
    });
  } catch (error) {
    return next(new errorHandler(error.message, 500));
  }
});

// Get a single public art
const getSinglelPublicArt = catchAsyncError(async (req, res, next) => {
  try {
    const id = parseInt(req.params.id);

    const art = await prisma.arts.findFirst({
      where: { id, status: { in: [artStatus.LIVE, artStatus.SOLD, artStatus.DISPUTED] } },
      include: { user: { select: PUBLIC_USER_FIELDS } },
    });

    if (!art) {
      return next(new errorHandler("Art not found", 404));
    }

    // Personalisation: remember that this buyer looked at the artwork
    if (req.user && req.user.userid !== art.userId) {
      trackInteraction(req.user.userid, art.id, "VIEW");
    }

    // "You may also like": hybrid recommender (look, subject, price + what other buyers liked)
    let relatedArts = [];
    try {
      relatedArts = await similarArts(art.id, 6);
    } catch (e) {
      console.error("[recommender]", e.message);
    }

    const withProfile = (user) =>
      user && {
        ...user,
        profileImage: user.images ? `${process.env.API_URL}/Images/${JSON.parse(user.images)}` : null,
      };

    res.status(200).json({
      success: true,
      art: {
        ...art,
        features: undefined,
        imageUrl: art.image ? `${process.env.API_URL}/Arts/${art.image}` : null,
        user: withProfile(art.user),
        relatedArts: relatedArts.map((r) => ({
          ...r,
          imageUrl: r.image ? `${process.env.API_URL}/Arts/${r.image}` : null,
          user: withProfile(r.user),
        })),
      },
    });
  } catch (error) {
    return next(new errorHandler(error.message, 500));
  }
});

module.exports = {
  createArt,
  updateArt,
  deleteArt,
  getAllArts,
  getSinglelArt,
  getAllPublicArts,
  getSinglelPublicArt,
};