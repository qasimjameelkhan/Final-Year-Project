// Reviews every new artwork before it goes live.
//
//   1. Compare with artwork already on ArtistryHub (image fingerprints)
//        same image by another user   -> REJECTED + strike + original artist notified
//        edited copy by another user  -> UNDER_REVIEW (admin compares side by side)
//        any copy of the artist's own work -> REJECTED (already listed), no strike
//   1b. Heavily cropped / zoomed copies, found by keypoint matching (python/MatchCrop.py)
//        of the artist's own work -> REJECTED, no strike; of someone else's -> UNDER_REVIEW
//   2. Search the web (Google Vision), if configured
//        found online                 -> UNDER_REVIEW + artist asked for proof of creation
//   3. Clean                          -> LIVE + registered on the blockchain
const fs = require("fs");
const path = require("path");
const os = require("os");
const sharp = require("sharp");
const { PrismaClient, artStatus } = require("@prisma/client");
const sendEmail = require("../email/sendEmail");
const { registerArtOnChain } = require("./blockchain");
const { runPython } = require("./python");

const prisma = new PrismaClient();
const ARTS_DIR = path.join(__dirname, "..", "Arts");

// Similarity thresholds (bits that differ out of 64)
const SAME_IMAGE_MAX = 5; // resized / recompressed copy
const EDITED_COPY_MAX = 12; // lightly cropped, filtered, recoloured copy (average of both fingerprints)
// ...and neither fingerprint may be far off. Pictures that are merely "light sky over
// dark ground" can share one fingerprint by chance, but then the other is 25+ bits away.
const EDITED_WORST_MAX = 20;
// Heavily cropped or zoomed copies change the hash too much, so they are found by
// matching keypoints instead (python/MatchCrop.py). Unrelated pictures score under ~10.
const CROP_MATCH_MIN = 30;

const STRIKE_BAN_DAYS = 30;

const artPath = (art) => path.join(ARTS_DIR, String(art.image).replace(/["\\]/g, ""));
const siteUrl = () => (process.env.FRONTEND_URL || "http://localhost:3000").replace(/\/$/, "");

const safeEmail = async (options) => {
  try {
    await sendEmail(options);
  } catch (err) {
    console.error("[email] could not send:", err.message);
  }
};

// ---------- Image fingerprints ----------

const bitsToHex = (bits) => BigInt(bits).toString(16).padStart(16, "0");

/** Average hash + difference hash, both 64-bit hex strings. `mirror` flips the image first. */
const computeHashes = async (filePath, mirror = false) => {
  const img = () => (mirror ? sharp(filePath).flop() : sharp(filePath));
  const a = await img().grayscale().resize(8, 8, { fit: "fill" }).raw().toBuffer();
  const avg = a.reduce((s, p) => s + p, 0) / a.length;
  let aHash = 0n;
  for (const p of a) aHash = (aHash << 1n) | (p > avg ? 1n : 0n);

  const d = await img().grayscale().resize(9, 8, { fit: "fill" }).raw().toBuffer();
  let dHash = 0n;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      dHash = (dHash << 1n) | (d[y * 9 + x + 1] > d[y * 9 + x] ? 1n : 0n);
    }
  }
  return { perceptualHash: bitsToHex(aHash), differenceHash: bitsToHex(dHash) };
};

const hamming = (hexA, hexB) => {
  let x = BigInt("0x" + hexA) ^ BigInt("0x" + hexB);
  let n = 0;
  while (x) {
    n += Number(x & 1n);
    x >>= 1n;
  }
  return n;
};

/** Store fingerprints for an artwork if it doesn't have them yet (older uploads). */
const ensureHashes = async (art) => {
  if (art.perceptualHash && art.differenceHash) return art;
  const file = artPath(art);
  if (!art.image || !fs.existsSync(file)) return art;
  const hashes = await computeHashes(file);
  return prisma.arts.update({ where: { id: art.id }, data: hashes });
};

/**
 * The closest existing artwork to `art`, with how different it is.
 * `mirrored` holds the upload's hashes when flipped left-to-right, to catch mirrored copies.
 */
const findClosestMatch = async (art, mirrored) => {
  const candidates = await prisma.arts.findMany({
    where: {
      id: { not: art.id },
      status: { in: [artStatus.LIVE, artStatus.SOLD, artStatus.UNDER_REVIEW, artStatus.DISPUTED] },
    },
  });
  let best = null;
  for (let c of candidates) {
    c = await ensureHashes(c);
    if (!c.perceptualHash || !c.differenceHash) continue;
    for (const h of [art, mirrored].filter(Boolean)) {
      const a = hamming(h.perceptualHash, c.perceptualHash);
      const d = hamming(h.differenceHash, c.differenceHash);
      const match = { art: c, worst: Math.max(a, d), score: Math.round((a + d) / 2), mirrored: h === mirrored };
      if (match.worst > EDITED_WORST_MAX) continue;
      if (!best || match.score < best.score) best = match;
    }
  }
  return best;
};

let cropWarned = false;

/**
 * Artworks in `arts` that `filePath` is a cropped, zoomed or edited copy of (best first).
 * Returns [] if OpenCV isn't installed, so the rest of the checks still run.
 */
const findCropMatches = async (filePath, arts) => {
  const list = arts
    .filter((a) => a.image && fs.existsSync(artPath(a)))
    .map((a) => ({ id: a.id, path: artPath(a) }));
  if (!list.length) return [];
  const tmp = path.join(os.tmpdir(), `artistryhub-crop-${Date.now()}-${Math.random().toString(36).slice(2)}.json`);
  fs.writeFileSync(tmp, JSON.stringify(list));
  try {
    const out = JSON.parse(await runPython("MatchCrop.py", [filePath, tmp], 90000));
    if (out.error) {
      if (!cropWarned) console.warn(`[crop check] skipped: ${out.error}`);
      cropWarned = true;
      return [];
    }
    return out.matches
      .filter((m) => m.inliers >= CROP_MATCH_MIN)
      .map((m) => ({ art: arts.find((a) => a.id === m.id), inliers: m.inliers }))
      .filter((m) => m.art);
  } catch (err) {
    console.warn(`[crop check] skipped: ${err.message.slice(0, 200)}`);
    return [];
  } finally {
    fs.unlink(tmp, () => {});
  }
};

/**
 * One of this artist's own artworks that `filePath` copies (resized, mirrored,
 * cropped, zoomed or edited), or null. An artist can't list the same work twice.
 */
const findOwnDuplicate = async (userId, filePath, excludeId = null) => {
  const [hashes, mirrored] = await Promise.all([computeHashes(filePath), computeHashes(filePath, true)]);
  const own = await prisma.arts.findMany({
    where: {
      userId,
      ...(excludeId ? { id: { not: excludeId } } : {}),
      status: { in: [artStatus.DRAFT, artStatus.LIVE, artStatus.SOLD, artStatus.UNDER_REVIEW, artStatus.DISPUTED] },
    },
  });
  if (!own.length) return null;
  for (let c of own) {
    c = await ensureHashes(c);
    if (!c.perceptualHash || !c.differenceHash) continue;
    for (const h of [hashes, mirrored]) {
      const a = hamming(h.perceptualHash, c.perceptualHash);
      const d = hamming(h.differenceHash, c.differenceHash);
      if ((a + d) / 2 <= EDITED_COPY_MAX && Math.max(a, d) <= EDITED_WORST_MAX) return c;
    }
  }
  const crop = await findCropMatches(filePath, own);
  return crop.length ? crop[0].art : null;
};

// ---------- Web search (Google Cloud Vision, Web Detection) ----------

/**
 * Returns the pages where this image already appears online, or null when the
 * web check isn't configured (GOOGLE_VISION_API_KEY missing).
 */
const searchWeb = async (filePath) => {
  const key = process.env.GOOGLE_VISION_API_KEY;
  if (!key) return null;

  const body = {
    requests: [
      {
        image: { content: fs.readFileSync(filePath).toString("base64") },
        features: [{ type: "WEB_DETECTION", maxResults: 10 }],
      },
    ],
  };
  const res = await fetch(`https://vision.googleapis.com/v1/images:annotate?key=${key}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Google Vision error ${res.status}`);
  const web = (await res.json()).responses?.[0]?.webDetection || {};

  // Ignore our own site, so a re-listing isn't flagged because of its own page.
  const ownHosts = [siteUrl(), process.env.API_URL || ""]
    .filter(Boolean)
    .map((u) => {
      try {
        return new URL(u).host;
      } catch {
        return "";
      }
    });
  const isOwn = (url) => ownHosts.some((h) => h && url.includes(h));

  const pages = (web.pagesWithMatchingImages || [])
    .filter((p) => p.url && !isOwn(p.url))
    .map((p) => ({
      url: p.url,
      title: (p.pageTitle || "").replace(/<[^>]+>/g, "").slice(0, 200),
      exact: !!p.fullMatchingImages?.length,
    }));
  const images = [...(web.fullMatchingImages || []), ...(web.partialMatchingImages || [])]
    .map((i) => i.url)
    .filter((u) => u && !isOwn(u));

  return { found: pages.length > 0 || images.length > 0, pages: pages.slice(0, 10), images: images.slice(0, 10) };
};

// ---------- Strikes ----------

/** Give a user a strike: 1 = warning, 2 = 30-day upload ban, 3 = account blocked. */
const addStrike = async (userId, reason) => {
  const user = await prisma.user.update({
    where: { userid: userId },
    data: { strikes: { increment: 1 } },
  });
  let consequence;
  if (user.strikes >= 3) {
    await prisma.user.update({ where: { userid: userId }, data: { isBlocked: true } });
    consequence = "Your account has been blocked because of repeated violations.";
  } else if (user.strikes === 2) {
    const until = new Date(Date.now() + STRIKE_BAN_DAYS * 24 * 60 * 60 * 1000);
    await prisma.user.update({ where: { userid: userId }, data: { uploadBanUntil: until } });
    consequence = `You cannot upload artwork until ${until.toDateString()}. One more strike will block your account.`;
  } else {
    consequence = "This is a warning. A second strike will stop you uploading for 30 days.";
  }
  refreshTrustLater(userId);
  await safeEmail({
    email: user.email,
    subject: `Strike ${user.strikes} on your ArtistryHub account`,
    payload: `Dear ${user.username},\n\nYou received a strike: ${reason}.\n${consequence}\n\nIf you believe this is a mistake, reply to this email.\n\nRegards,\nArtistryHub Team`,
  });
  return user.strikes;
};

/** Error message if this user may not upload right now, otherwise null. */
const uploadBlockReason = async (userId) => {
  const user = await prisma.user.findUnique({ where: { userid: userId } });
  if (!user) return "User not found";
  if (user.isBlocked) return "Your account is blocked";
  if (user.type === "ARTIST" && !user.isVerifiedArtist) return "Your artist account is still being verified";
  if (user.uploadBanUntil && user.uploadBanUntil > new Date()) {
    return `You cannot upload artwork until ${user.uploadBanUntil.toDateString()} because of a strike`;
  }
  // New and restricted artists have a weekly upload limit until they build trust
  const { weeklyUploadLimit } = require("./artistVerification");
  const limit = weeklyUploadLimit(user.trustLevel);
  if (limit !== null) {
    const recent = await prisma.arts.count({
      where: { userId, createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } },
    });
    if (recent >= limit) {
      return `New artists can upload ${limit} artwork${limit > 1 ? "s" : ""} a week. Connect your Instagram or make a few sales to raise your limit.`;
    }
  }
  return null;
};

const refreshTrustLater = (userId) =>
  require("./artistVerification")
    .refreshTrust(userId)
    .catch(() => {});

// ---------- Main pipeline ----------

const goLive = async (art, extra = {}) => {
  const updated = await prisma.arts.update({
    where: { id: art.id },
    data: { status: artStatus.LIVE, isApproved: true, ...extra },
  });
  registerArtOnChain(art.id)
    .then(() => refreshTrustLater(art.userId))
    .catch((e) => console.error("[blockchain]", e.message));
  require("./recommender").ensureFeatures(updated).catch(() => {});
  return updated;
};

const rejectOwnDuplicate = async (art, original, matchInfo) => {
  await prisma.arts.update({
    where: { id: art.id },
    data: { status: artStatus.REJECTED, ...matchInfo, reviewReason: "DUPLICATE_OWN" },
  });
  await safeEmail({
    email: art.user.email,
    subject: "You've already uploaded this artwork",
    payload: `Dear ${art.user.username},\n\n"${art.title}" is the same picture as your artwork "${original.title}", which is already on ArtistryHub, so it wasn't listed again. To change the price or details, edit "${original.title}" from your Artworks page.\n\nRegards,\nArtistryHub Team`,
  });
  return { outcome: "DUPLICATE_OWN", matchedArtId: original.id };
};

const sendToReviewAsEdited = async (art, original, matchInfo) => {
  await prisma.arts.update({
    where: { id: art.id },
    data: { status: artStatus.UNDER_REVIEW, ...matchInfo, reviewReason: "EDITED_COPY" },
  });
  await safeEmail({
    email: art.user.email,
    subject: "Your artwork is being reviewed",
    payload: `Dear ${art.user.username},\n\n"${art.title}" looks similar to an artwork already on ArtistryHub, so a moderator will review it. You can speed this up by uploading proof of creation (work-in-progress photos, a layered file, or the original high-resolution file) from your Artworks page.\n\nRegards,\nArtistryHub Team`,
  });
  return { outcome: "REVIEW_EDITED_COPY", matchedArtId: original.id };
};

/**
 * Review one DRAFT artwork. Returns { outcome, ... } where outcome is
 * LIVE | DUPLICATE_OWN | REJECTED_COPY | REVIEW_EDITED_COPY | REVIEW_FOUND_ONLINE.
 */
const reviewArt = async (artId) => {
  let art = await prisma.arts.findUnique({ where: { id: artId }, include: { user: true } });
  if (!art || art.status !== artStatus.DRAFT) return { outcome: "SKIPPED" };

  const file = artPath(art);
  const hashes = await computeHashes(file);
  art = { ...art, ...(await prisma.arts.update({ where: { id: art.id }, data: hashes })) };

  // 1. Compare with ArtistryHub (as uploaded, and mirrored)
  const match = await findClosestMatch(art, await computeHashes(file, true));
  if (match && match.score <= EDITED_COPY_MAX) {
    const original = match.art;
    const sameArtist = original.userId === art.userId;
    const matchInfo = { matchedArtId: original.id, matchDistance: match.score };

    // The same artist uploading the same picture again (resized, mirrored or edited): not allowed.
    // No strike, because it's their own work.
    if (sameArtist) return rejectOwnDuplicate(art, original, matchInfo);

    if (match.worst <= SAME_IMAGE_MAX) {
      await prisma.arts.update({
        where: { id: art.id },
        data: { status: artStatus.REJECTED, ...matchInfo, reviewReason: "SAME_AS_EXISTING" },
      });
      await addStrike(art.userId, `"${art.title}" is a copy of an artwork already on ArtistryHub`);
      await safeEmail({
        email: art.user.email,
        subject: "Duplicate Art Submission Detected",
        payload: `Dear ${art.user.username},\n\n"${art.title}" matches an artwork that another artist already registered on ArtistryHub, so it was rejected.\n\nIf this is YOUR original work, you can file an authorship claim with proof here:\n${siteUrl()}/claim/${original.id}?mine=${art.id}\n\nRegards,\nArtistryHub Team`,
      });
      const owner = await prisma.user.findUnique({ where: { userid: original.userId } });
      if (owner) {
        await safeEmail({
          email: owner.email,
          subject: "Someone tried to upload a copy of your artwork",
          payload: `Dear ${owner.username},\n\nSomeone tried to upload a copy of your artwork "${original.title}". We blocked it automatically and the uploader received a strike. No action is needed from you.\n\nRegards,\nArtistryHub Team`,
        });
      }
      return { outcome: "REJECTED_COPY", matchedArtId: original.id };
    }

    return sendToReviewAsEdited(art, original, matchInfo);
  }

  // 1b. Heavily cropped or zoomed copies (the hash check above can't see these)
  const pool = await prisma.arts.findMany({
    where: {
      id: { not: art.id },
      status: { in: [artStatus.LIVE, artStatus.SOLD, artStatus.UNDER_REVIEW, artStatus.DISPUTED] },
    },
    orderBy: { id: "desc" },
    take: 300,
  });
  const crop = (await findCropMatches(file, pool))[0];
  if (crop) {
    const matchInfo = { matchedArtId: crop.art.id };
    if (crop.art.userId === art.userId) return rejectOwnDuplicate(art, crop.art, matchInfo);
    return sendToReviewAsEdited(art, crop.art, matchInfo);
  }

  // 2. Search the web
  let web = null;
  try {
    web = await searchWeb(file);
  } catch (err) {
    console.error("[web check] failed, continuing without it:", err.message);
  }
  if (web?.found) {
    await prisma.arts.update({
      where: { id: art.id },
      data: { status: artStatus.UNDER_REVIEW, reviewReason: "FOUND_ONLINE", webMatches: web },
    });
    await safeEmail({
      email: art.user.email,
      subject: "Please confirm you created this artwork",
      payload: `Dear ${art.user.username},\n\nWe found "${art.title}" on other websites. If you created it, please upload proof (work-in-progress photos, a layered PSD/Procreate file, the original high-resolution file, or a link to your own earlier post) from your Artworks page. A moderator will then approve it.\n\nRegards,\nArtistryHub Team`,
    });
    return { outcome: "REVIEW_FOUND_ONLINE", web };
  }

  // 3. Clean
  await goLive(art, { reviewReason: null });
  await safeEmail({
    email: art.user.email,
    subject: "Art Approved",
    payload: `Dear ${art.user.username},\n\nYour art "${art.title}" has been approved and registered as your original work.\n\nRegards,\nArtistryHub Team`,
  });
  return { outcome: "LIVE", webChecked: web !== null };
};

/** Review every artwork waiting in DRAFT, oldest first. */
const reviewPendingArts = async () => {
  const pending = await prisma.arts.findMany({
    where: { status: artStatus.DRAFT },
    orderBy: { createdAt: "asc" },
    select: { id: true },
  });
  const results = [];
  for (const { id } of pending) {
    try {
      results.push({ id, ...(await reviewArt(id)) });
    } catch (err) {
      console.error(`[review] art ${id} failed:`, err.message);
      results.push({ id, outcome: "ERROR", error: err.message });
    }
  }
  return results;
};

module.exports = {
  reviewArt,
  reviewPendingArts,
  goLive,
  addStrike,
  uploadBlockReason,
  findOwnDuplicate,
  findCropMatches,
  computeHashes,
  hamming,
  searchWeb,
  safeEmail,
  SAME_IMAGE_MAX,
  EDITED_COPY_MAX,
  EDITED_WORST_MAX,
};