// Authorship claims: "this artwork on ArtistryHub is mine and was stolen".
//
// open:     the claimed listing is frozen (DISPUTED), can't be bought, and its
//           on-chain record is flagged; the uploader is asked to respond.
// dismiss:  the listing goes back to how it was.
// uphold:   the listing is removed, the uploader is blocked, the buyer (if any) is
//           refunded, and authorship moves to the real artist (on-chain too).
const { PrismaClient, artStatus } = require("@prisma/client");
const { safeEmail } = require("./artReview");
const { refundOrder } = require("./earnings");
const { flagDisputeOnChain, reassignAuthorOnChain, registerArtOnChain } = require("./blockchain");

const prisma = new PrismaClient();

class DisputeError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

const siteUrl = () => (process.env.FRONTEND_URL || "http://localhost:3000").replace(/\/$/, "");
const CLAIMABLE = [artStatus.LIVE, artStatus.SOLD, artStatus.UNDER_REVIEW];

const openDispute = async ({ claimantId, claimedArtId, claimantArtId, message, links, evidence }) => {
  const claimed = await prisma.arts.findUnique({ where: { id: claimedArtId }, include: { user: true } });
  if (!claimed) throw new DisputeError("Artwork not found", 404);
  if (claimed.userId === claimantId) throw new DisputeError("You cannot claim your own artwork");
  if (!CLAIMABLE.includes(claimed.status)) {
    throw new DisputeError(
      claimed.status === artStatus.DISPUTED
        ? "This artwork is already under review for another claim"
        : "This artwork cannot be claimed"
    );
  }
  if (!message || message.trim().length < 20) {
    throw new DisputeError("Please explain in at least 20 characters why this is your work");
  }
  if (!evidence?.length && !links?.length) {
    throw new DisputeError("Please add at least one piece of proof (a file or a link to an earlier post)");
  }
  if (claimantArtId) {
    const own = await prisma.arts.findUnique({ where: { id: claimantArtId } });
    if (!own || own.userId !== claimantId) throw new DisputeError("That upload is not yours");
  }

  const dispute = await prisma.$transaction(async (tx) => {
    const d = await tx.dispute.create({
      data: {
        claimantId,
        claimedArtId,
        claimantArtId: claimantArtId || null,
        message: message.trim(),
        links: links || [],
        evidence: evidence || [],
        previousStatus: claimed.status,
      },
    });
    await tx.arts.update({ where: { id: claimedArtId }, data: { status: artStatus.DISPUTED } });
    return d;
  });

  flagDisputeOnChain(claimedArtId, true).catch(() => {});
  await safeEmail({
    email: claimed.user.email,
    subject: "An authorship claim was filed against your artwork",
    payload: `Dear ${claimed.user.username},\n\nAnother artist says "${claimed.title}" is their work. The listing is paused while we review the claim.\n\nIf you created it, please respond with your proof (work-in-progress photos, layered files, the original file) within 7 days from your dashboard:\n${siteUrl()}/artist-dashboard\n\nRegards,\nArtistryHub Team`,
  });
  return dispute;
};

const respondToDispute = async ({ disputeId, userId, response, evidence }) => {
  const d = await prisma.dispute.findUnique({ where: { id: disputeId }, include: { claimedArt: true } });
  if (!d) throw new DisputeError("Claim not found", 404);
  if (d.claimedArt.userId !== userId) throw new DisputeError("Only the uploader can respond", 403);
  if (d.status !== "OPEN") throw new DisputeError("This claim is already decided");
  if (!response || response.trim().length < 10) throw new DisputeError("Please write a response");
  return prisma.dispute.update({
    where: { id: disputeId },
    data: { response: response.trim(), responseEvidence: evidence || [] },
  });
};

/**
 * decision: "UPHOLD" | "DISMISS".  options.strikeClaimant: give the claimant a strike
 * for a claim that was clearly false (dismiss only).
 */
const resolveDispute = async ({ disputeId, decision, adminNote, strikeClaimant = false }) => {
  const d = await prisma.dispute.findUnique({
    where: { id: disputeId },
    include: {
      claimant: true,
      claimedArt: { include: { user: true, orders: true } },
      claimantArt: true,
    },
  });
  if (!d) throw new DisputeError("Claim not found", 404);
  if (d.status !== "OPEN") throw new DisputeError("This claim is already decided");
  if (!["UPHOLD", "DISMISS"].includes(decision)) throw new DisputeError("Decision must be UPHOLD or DISMISS");

  const { addStrike } = require("./artReview");

  if (decision === "DISMISS") {
    await prisma.$transaction([
      prisma.dispute.update({
        where: { id: d.id },
        data: { status: "DISMISSED", adminNote, resolvedAt: new Date() },
      }),
      prisma.arts.update({ where: { id: d.claimedArtId }, data: { status: d.previousStatus } }),
    ]);
    flagDisputeOnChain(d.claimedArtId, false).catch(() => {});
    if (strikeClaimant) await addStrike(d.claimantId, "an authorship claim you filed was found to be false");
    await safeEmail({
      email: d.claimant.email,
      subject: "Your authorship claim was not accepted",
      payload: `Dear ${d.claimant.username},\n\nAfter reviewing the evidence, we could not confirm your claim on "${d.claimedArt.title}".${adminNote ? `\n\nModerator note: ${adminNote}` : ""}\n\nRegards,\nArtistryHub Team`,
    });
    await safeEmail({
      email: d.claimedArt.user.email,
      subject: "The claim against your artwork was dismissed",
      payload: `Dear ${d.claimedArt.user.username},\n\nThe claim on "${d.claimedArt.title}" was dismissed and your listing is active again.\n\nRegards,\nArtistryHub Team`,
    });
    return { decision: "DISMISSED" };
  }

  // ----- UPHOLD -----
  const thief = d.claimedArt.user;
  const wasSold = d.previousStatus === artStatus.SOLD;

  await prisma.$transaction([
    prisma.dispute.update({
      where: { id: d.id },
      data: { status: "UPHELD", adminNote, resolvedAt: new Date() },
    }),
    prisma.arts.update({ where: { id: d.claimedArtId }, data: { status: artStatus.REMOVED } }),
    prisma.user.update({
      where: { userid: thief.userid },
      data: { isBlocked: true, strikes: { increment: 1 } },
    }),
  ]);

  // Refund the buyer if the stolen artwork had been sold
  let refund = null;
  const order = d.claimedArt.orders.find((o) => o.status !== "refunded");
  if (wasSold && order) {
    refund = await refundOrder(order.id);
    const buyer = await prisma.user.findUnique({ where: { userid: order.userId } });
    await safeEmail({
      email: buyer.email,
      subject: "You have been refunded",
      payload: `Dear ${buyer.username},\n\n"${d.claimedArt.title}", which you bought, was proven to be stolen from another artist. We refunded the full price (${order.totalPrice}) to your ArtistryHub wallet.\n\nRegards,\nArtistryHub Team`,
    });
  }

  // The artwork is the claimant's: move the on-chain authorship record to them.
  // Copies of that exact file will now verify as the claimant's work.
  if (d.claimedArt.chainStatus === "REGISTERED") {
    const tx = await reassignAuthorOnChain(d.claimedArtId, d.claimantId);
    if (tx) await prisma.arts.update({ where: { id: d.claimedArtId }, data: { chainStatus: "TRANSFERRED" } });
  }

  // Put the claimant's own upload live (often the one that was rejected as a "copy")
  let restoredArtId = null;
  if (d.claimantArt) {
    restoredArtId = d.claimantArt.id;
    await prisma.arts.update({
      where: { id: restoredArtId },
      data: { status: artStatus.LIVE, isApproved: true, authorshipCorrected: true },
    });
    // Same file -> linked to the corrected record; different file -> registered fresh
    await registerArtOnChain(restoredArtId).catch(() => {});
  }

  // If the real artist got a strike when their upload was rejected as a "copy", take it back
  if (d.claimantArt?.reviewReason === "SAME_AS_EXISTING" && d.claimant.strikes > 0) {
    const strikes = d.claimant.strikes - 1;
    await prisma.user.update({
      where: { userid: d.claimantId },
      data: { strikes, ...(strikes < 2 ? { uploadBanUntil: null } : {}) },
    });
  }

  const { refreshTrust } = require("./artistVerification");
  await refreshTrust(thief.userid);
  await refreshTrust(d.claimantId);

  await safeEmail({
    email: d.claimant.email,
    subject: "Your authorship claim was accepted",
    payload: `Dear ${d.claimant.username},\n\nWe confirmed that "${d.claimedArt.title}" is your work. The copy has been removed${
      restoredArtId
        ? " and your upload is now live with a corrected certificate of authorship"
        : `. You can now upload it yourself: ${siteUrl()}/artist-dashboard`
    }.\n\nRegards,\nArtistryHub Team`,
  });
  await safeEmail({
    email: thief.email,
    subject: "Your account has been blocked",
    payload: `Dear ${thief.username},\n\n"${d.claimedArt.title}" was proven to be another artist's work. The listing was removed and your account has been blocked.${adminNote ? `\n\nModerator note: ${adminNote}` : ""}\n\nRegards,\nArtistryHub Team`,
  });

  return { decision: "UPHELD", refund, restoredArtId };
};

module.exports = { openDispute, respondToDispute, resolveDispute, DisputeError };
