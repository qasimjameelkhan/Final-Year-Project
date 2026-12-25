// Scheduled jobs. Required once from server.js.
const cron = require("node-cron");
const { reviewPendingArts } = require("../utils/artReview");
const { releaseDueHolds } = require("../utils/earnings");
const { verifyPendingArtists, refreshAllTrust } = require("../utils/artistVerification");
const { retryFailedRegistrations, processDisputeDeadlines } = require("../utils/automation");

// Artist portfolios are now checked by the automatic artist verification
// (utils/artistVerification.js), which also runs the original CheckPDF.py text check.
const runCheckPDF = () => verifyPendingArtists();

// Reviews every artwork waiting in DRAFT (copy tiers, web check, blockchain).
// Runs one batch at a time so two uploads never review the same artwork twice.
let reviewRunning = Promise.resolve();
const runCheckArts = () => {
  reviewRunning = reviewRunning.catch(() => {}).then(() => reviewPendingArts());
  return reviewRunning;
};

// Every hour: review waiting artworks and artists, pay out due earnings,
// retry failed blockchain registrations and enforce claim deadlines
cron.schedule("7 * * * *", async () => {
  const jobs = [
    ["art review", () => runCheckArts()],
    ["artist verification", () => verifyPendingArtists()],
    ["earnings payout", () => releaseDueHolds()],
    ["blockchain retry", () => retryFailedRegistrations()],
    ["claim deadlines", () => processDisputeDeadlines()],
  ];
  for (const [name, job] of jobs) {
    try {
      await job();
    } catch (e) {
      console.error(`[cron] ${name} failed:`, e.message);
    }
  }
});

// Every night: recalculate all artists' trust scores
cron.schedule("17 3 * * *", () => {
  refreshAllTrust().catch((e) => console.error("[cron] trust scores failed:", e.message));
});

module.exports = { runCheckArts, runCheckPDF };
