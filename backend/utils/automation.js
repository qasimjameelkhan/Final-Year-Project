// Background jobs that keep ArtistryHub running without an admin.
const { PrismaClient, artStatus } = require("@prisma/client");
const { registerArtOnChain, isEnabled } = require("./blockchain");
const { safeEmail } = require("./artReview");

const prisma = new PrismaClient();
const DAY = 24 * 60 * 60 * 1000;
const MAX_CHAIN_RETRIES = 5;
const siteUrl = () => (process.env.FRONTEND_URL || "http://localhost:3000").replace(/\/$/, "");

/**
 * Retry blockchain registrations that failed (network down, out of test funds...)
 * or got stuck half-way, up to 5 times per artwork.
 */
const retryFailedRegistrations = async () => {
  if (!isEnabled()) return 0;
  const stuckBefore = new Date(Date.now() - 60 * 60 * 1000);
  const arts = await prisma.arts.findMany({
    where: {
      status: { in: [artStatus.LIVE, artStatus.SOLD] },
      chainRetries: { lt: MAX_CHAIN_RETRIES },
      OR: [
        { chainStatus: "FAILED" },
        { chainStatus: null },
        { chainStatus: "PENDING", updatedAt: { lt: stuckBefore } },
      ],
    },
    select: { id: true },
    take: 25,
  });
  let fixed = 0;
  for (const { id } of arts) {
    await prisma.arts.update({ where: { id }, data: { chainRetries: { increment: 1 } } });
    const result = await registerArtOnChain(id).catch(() => null);
    if (result?.chainStatus === "REGISTERED") fixed += 1;
  }
  return fixed;
};

/**
 * Claim deadlines: the accused uploader has CLAIM_RESPONSE_DAYS (default 7) to respond.
 * Two days before, they get a reminder; when time is up, admins are told the claim
 * is ready to decide and it is marked "no response".
 */
const processDisputeDeadlines = async () => {
  const days = Number(process.env.CLAIM_RESPONSE_DAYS || 7);
  const now = Date.now();
  const open = await prisma.dispute.findMany({
    where: { status: "OPEN", response: null },
    include: { claimedArt: { include: { user: true } }, claimant: true },
  });
  let reminded = 0;
  let escalated = 0;
  for (const d of open) {
    const age = now - new Date(d.createdAt).getTime();
    const deadline = new Date(new Date(d.createdAt).getTime() + days * DAY);

    if (age >= days * DAY && !d.escalatedAt) {
      await prisma.dispute.update({ where: { id: d.id }, data: { escalatedAt: new Date() } });
      const admins = await prisma.user.findMany({ where: { type: "ADMIN" }, select: { email: true, username: true } });
      for (const a of admins) {
        await safeEmail({
          email: a.email,
          subject: `Claim #${d.id} is ready to decide (no response)`,
          payload: `Hi ${a.username},\n\n${d.claimant.username}'s claim on "${d.claimedArt.title}" got no response from the uploader within ${days} days. It's ready for a decision:\n${siteUrl()}/admin-disputes\n\nArtistryHub`,
        });
      }
      escalated += 1;
    } else if (age >= (days - 2) * DAY && !d.reminderSentAt) {
      await prisma.dispute.update({ where: { id: d.id }, data: { reminderSentAt: new Date() } });
      await safeEmail({
        email: d.claimedArt.user.email,
        subject: "Reminder: please respond to the claim on your artwork",
        payload: `Dear ${d.claimedArt.user.username},\n\nAnother artist claimed "${d.claimedArt.title}". Please respond with your proof by ${deadline.toDateString()}. After that, a moderator will decide using the evidence available.\n\n${siteUrl()}/artist-dashboard\n\nRegards,\nArtistryHub Team`,
      });
      reminded += 1;
    }
  }
  return { reminded, escalated };
};

module.exports = { retryFailedRegistrations, processDisputeDeadlines };
