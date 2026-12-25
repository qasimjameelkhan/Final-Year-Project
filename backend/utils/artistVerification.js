// Automatic artist verification and trust scores.
//
// When an artist signs up, their portfolio PDF is checked automatically:
//   1. the artwork images are extracted from the PDF (Python, PyPDF2)
//   2. each image is compared with every artwork and every other artist's portfolio
//      on ArtistryHub (image fingerprints, mirror-aware)
//   3. each image is searched on the web (Google Vision), if configured
//   4. the PDF text is compared with other artists' portfolios (existing CheckPDF.py)
//   5. images also found on the artist's OWN Instagram count as proof of ownership
//
// Clean portfolios are approved automatically. Anything suspicious goes to the
// admin "Artist Verification" queue. Every artist also gets a 0-100 trust score.
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const { PrismaClient, userType, artStatus } = require("@prisma/client");
const { runPython } = require("./python");
const { computeHashes, hamming, searchWeb, safeEmail, EDITED_COPY_MAX, EDITED_WORST_MAX } = require("./artReview");

const prisma = new PrismaClient();
const BACKEND = path.join(__dirname, "..");
const CHECK_DIR = path.join(BACKEND, "Files", "portfolio-checks");
const MAX_IMAGES = 8; // images taken from a portfolio
const MAX_WEB_CHECKS = 4; // Google Vision calls per artist (cost control)
const IG_GRAPH = () => `https://graph.instagram.com/${process.env.INSTAGRAM_GRAPH_VERSION || "v26.0"}`;

const siteUrl = () => (process.env.FRONTEND_URL || "http://localhost:3000").replace(/\/$/, "");
const DAY = 24 * 60 * 60 * 1000;

// ---------- Trust score ----------

/**
 * 0-100 score from verification, linked accounts, history and behaviour.
 * VERIFIED >= 60, NEW 30-59, RESTRICTED < 30.
 */
const computeTrust = async (userId) => {
  const user = await prisma.user.findUnique({ where: { userid: userId } });
  if (!user) return null;
  const parts = [];
  const add = (label, points) => points && parts.push({ label, points });

  if (["AUTO_APPROVED", "APPROVED"].includes(user.verificationStatus)) add("Portfolio checked and clean", 35);
  else if (!user.verificationStatus && user.isVerifiedArtist) add("Approved by an admin", 35); // approved before automatic checks existed
  if (user.instagramLinkedAt) add("Instagram account connected", 25);
  if (user.instagramMatches > 0) add("Portfolio matches their own Instagram posts", 10);
  if (user.socialVerifiedAt) add("Social profile confirmed (bio code)", user.instagramLinkedAt ? 5 : 20);

  const months = (Date.now() - new Date(user.createdAt).getTime()) / (30 * DAY);
  add("Time on ArtistryHub", Math.min(10, Math.floor(months * 2)));

  const sales = await prisma.order.count({ where: { art: { userId }, status: { not: "refunded" } } });
  add(`${sales} completed sale(s)`, Math.min(15, sales * 3));

  const registered = await prisma.arts.count({ where: { userId, chainStatus: "REGISTERED", status: { in: [artStatus.LIVE, artStatus.SOLD] } } });
  add(`${registered} registered original artwork(s)`, Math.min(10, registered));

  if (user.strikes > 0) add(`${user.strikes} strike(s)`, -20 * user.strikes);
  const upheld = await prisma.dispute.count({ where: { status: "UPHELD", claimedArt: { userId } } });
  if (upheld > 0) add(`${upheld} upheld authorship claim(s) against them`, -40 * upheld);

  let score = parts.reduce((s, p) => s + p.points, 0);
  if (user.isBlocked) score = 0;
  score = Math.max(0, Math.min(100, score));
  const level = score >= 60 ? "VERIFIED" : score >= 30 ? "NEW" : "RESTRICTED";
  return { score, level, parts };
};

/** Recalculate and save a user's trust score (never throws). */
const refreshTrust = async (userId) => {
  try {
    const t = await computeTrust(userId);
    if (!t) return null;
    await prisma.user.update({ where: { userid: userId }, data: { trustScore: t.score, trustLevel: t.level } });
    return t;
  } catch (err) {
    console.error("[trust] refresh failed:", err.message);
    return null;
  }
};

const refreshAllTrust = async () => {
  const artists = await prisma.user.findMany({ where: { type: userType.ARTIST }, select: { userid: true } });
  for (const a of artists) await refreshTrust(a.userid);
  return artists.length;
};

/** How many uploads a trust level allows per 7 days (null = unlimited). */
const weeklyUploadLimit = (level) => (level === "RESTRICTED" ? 1 : level === "NEW" ? 5 : null);

// ---------- Portfolio checks ----------

const portfolioPdf = (user) => {
  if (!user.files) return null;
  const name = String(user.files).replace(/["\\[\]]/g, "");
  const p = path.join(BACKEND, "Files", name);
  return fs.existsSync(p) ? p : null;
};

const extractImages = async (pdfPath, userId) => {
  const out = path.join(CHECK_DIR, String(userId));
  fs.rmSync(out, { recursive: true, force: true });
  const json = await runPython("ExtractPortfolioImages.py", [pdfPath, out, String(MAX_IMAGES)], 90000);
  const parsed = JSON.parse(json);
  if (!Array.isArray(parsed)) throw new Error(parsed.error || "could not read portfolio");
  return parsed;
};

const closeEnough = (h, other) => {
  const a = hamming(h.perceptualHash, other.perceptualHash);
  const d = hamming(h.differenceHash, other.differenceHash);
  // both fingerprints must agree, so pictures that merely share a layout don't match
  return Math.max(a, d) <= EDITED_WORST_MAX ? Math.round((a + d) / 2) : 64;
};

/** Fingerprints of everything other users have on ArtistryHub (artworks + portfolios). */
const otherUsersFingerprints = async (userId) => {
  const arts = await prisma.arts.findMany({
    where: { userId: { not: userId }, status: { notIn: [artStatus.REJECTED, artStatus.REMOVED] } },
    select: { id: true, title: true, userId: true, image: true, perceptualHash: true, differenceHash: true },
  });
  const list = [];
  for (const a of arts) {
    let { perceptualHash, differenceHash } = a;
    if (!perceptualHash || !differenceHash) {
      const file = path.join(BACKEND, "Arts", String(a.image || "").replace(/["\\]/g, ""));
      if (!a.image || !fs.existsSync(file)) continue;
      ({ perceptualHash, differenceHash } = await computeHashes(file));
      await prisma.arts.update({ where: { id: a.id }, data: { perceptualHash, differenceHash } });
    }
    list.push({ kind: "artwork", id: a.id, title: a.title, userId: a.userId, perceptualHash, differenceHash });
  }
  const others = await prisma.user.findMany({
    where: { userid: { not: userId }, type: userType.ARTIST, verificationReport: { not: null } },
    select: { userid: true, username: true, verificationReport: true },
  });
  for (const o of others) {
    for (const img of o.verificationReport?.images || []) {
      if (img.hashes) list.push({ kind: "portfolio", userId: o.userid, title: `${o.username}'s portfolio`, ...img.hashes });
    }
  }
  return list;
};

const ownProfileMatchers = (user) => {
  const needles = [];
  if (user.instagramUsername) needles.push(`instagram.com/${user.instagramUsername.toLowerCase()}`);
  if (user.socialVerifiedAt && user.socialProfileUrl) {
    try {
      const u = new URL(user.socialProfileUrl);
      needles.push((u.host + u.pathname).replace(/^www\./, "").replace(/\/$/, "").toLowerCase());
    } catch {}
  }
  return (url) => needles.some((n) => String(url).toLowerCase().replace("://www.", "://").includes(n));
};

/**
 * Run all automatic checks for one artist and decide.
 * Admin decisions (APPROVED / REJECTED) are never overwritten unless `force` is set.
 */
const verifyArtist = async (userId, { force = false } = {}) => {
  const user = await prisma.user.findUnique({ where: { userid: userId } });
  if (!user || user.type !== userType.ARTIST) return null;
  if (!force && ["APPROVED", "REJECTED"].includes(user.verificationStatus)) return refreshTrust(userId);

  const report = {
    checkedAt: new Date().toISOString(),
    images: [],
    flags: [],
    instagram: user.verificationReport?.instagram || null,
    webChecked: false,
  };
  const pdf = portfolioPdf(user);

  if (!pdf) {
    report.flags.push({ type: "NO_PORTFOLIO", message: "No portfolio PDF was uploaded." });
  } else {
    // (a) PDF text compared with other portfolios (original CheckPDF.py)
    try {
      const out = await runPython("CheckPDF.py", [pdf, new Date(user.createdAt).toISOString().slice(0, 10)], 60000);
      if (out.toLowerCase() === "true") {
        report.flags.push({ type: "PDF_DUPLICATE", message: "The portfolio text is almost identical to another artist's portfolio." });
      }
    } catch (err) {
      report.pdfTextCheckError = err.message.slice(0, 200);
      console.warn(`[verification] PDF text check failed for user ${userId}: ${err.message.slice(0, 300)}`);
    }

    // (b) images
    let files = [];
    try {
      files = await extractImages(pdf, userId);
    } catch (err) {
      report.extractError = err.message.slice(0, 200);
      console.warn(`[verification] could not read images from the portfolio of user ${userId}: ${err.message.slice(0, 300)}`);
    }
    const others = files.length ? await otherUsersFingerprints(userId) : [];
    const igHashes = report.instagram?.hashes || [];
    const isOwnPage = ownProfileMatchers(user);
    let webCalls = 0;
    let igMatches = 0;

    for (const file of files) {
      const hashes = await computeHashes(file);
      const mirrored = await computeHashes(file, true);
      const entry = {
        file: path.relative(path.join(BACKEND, "Files"), file).split(path.sep).join("/"),
        hashes,
        matches: [],
        web: null,
        onOwnInstagram: false,
      };

      for (const o of others) {
        const distance = Math.min(closeEnough(hashes, o), closeEnough(mirrored, o));
        if (distance <= EDITED_COPY_MAX) entry.matches.push({ kind: o.kind, id: o.id, title: o.title, userId: o.userId, distance });
      }
      entry.onOwnInstagram = igHashes.some((ig) => closeEnough(hashes, ig) <= EDITED_COPY_MAX);
      if (entry.onOwnInstagram) igMatches += 1;

      if (webCalls < MAX_WEB_CHECKS && !entry.onOwnInstagram) {
        try {
          const web = await searchWeb(file);
          if (web) {
            webCalls += 1;
            report.webChecked = true;
            const foreign = web.pages.filter((p) => !isOwnPage(p.url));
            entry.web = { found: web.found, pages: web.pages, foreignPages: foreign.length };
          }
        } catch (err) {
          entry.webError = err.message.slice(0, 120);
        }
      }
      report.images.push(entry);
    }

    report.imageCount = files.length;
    const copied = report.images.filter((i) => i.matches.length);
    const online = report.images.filter((i) => i.web?.found && i.web.foreignPages > 0 && !i.onOwnInstagram);
    if (copied.length) {
      report.flags.push({ type: "COPIED", message: `${copied.length} portfolio image(s) match artwork already on ArtistryHub by other users.` });
    }
    if (online.length) {
      report.flags.push({ type: "FOUND_ONLINE", message: `${online.length} portfolio image(s) appear on other websites.` });
    }
    if (!files.length) report.flags.push({ type: "NO_IMAGES", message: "No artwork images could be read from the portfolio PDF." });
    await prisma.user.update({ where: { userid: userId }, data: { instagramMatches: igMatches } });
  }

  // Decision: suspicious -> admin; no images to check -> approved as a NEW artist (uploads are still checked one by one)
  const serious = report.flags.filter((f) => ["COPIED", "FOUND_ONLINE", "PDF_DUPLICATE"].includes(f.type));
  const approved = serious.length === 0;
  const wasApproved = user.isVerifiedArtist;
  await prisma.user.update({
    where: { userid: userId },
    data: {
      verificationReport: report,
      verificationStatus: approved ? "AUTO_APPROVED" : "NEEDS_REVIEW",
      isVerifiedArtist: approved ? true : user.isVerifiedArtist && user.verificationStatus === "APPROVED",
      verifiedAt: approved ? new Date() : user.verifiedAt,
    },
  });
  const trust = await refreshTrust(userId);

  if (approved && !wasApproved) {
    await safeEmail({
      email: user.email,
      subject: "Your artist account is approved",
      payload: `Dear ${user.username},\n\nWe checked your portfolio automatically and approved your artist account. You can start uploading artworks now.\n\nTip: connect your Instagram account from the Verification tab to earn the "Verified Artist" badge.\n\n${siteUrl()}/artist-dashboard\n\nRegards,\nArtistryHub Team`,
    });
  } else if (!approved && user.verificationStatus !== "NEEDS_REVIEW") {
    await safeEmail({
      email: user.email,
      subject: "We need a little more information",
      payload: `Dear ${user.username},\n\nSome images in your portfolio also appear elsewhere. To prove they're yours, connect your Instagram account from your dashboard (it's instant), or add a link to your profile on another site. A moderator will then review your account.\n\n${siteUrl()}/artist-dashboard\n\nRegards,\nArtistryHub Team`,
    });
  }
  return { status: approved ? "AUTO_APPROVED" : "NEEDS_REVIEW", flags: report.flags, trust };
};

/** Verify artists who haven't been checked yet (signed up before this existed, or a failed run). */
const verifyPendingArtists = async () => {
  const pending = await prisma.user.findMany({
    where: {
      type: userType.ARTIST,
      isBlocked: false,
      OR: [{ verificationStatus: null }, { verificationStatus: "PENDING" }],
    },
    select: { userid: true },
    take: 20,
  });
  for (const p of pending) {
    try {
      await verifyArtist(p.userid);
    } catch (err) {
      console.error(`[verification] artist ${p.userid} failed:`, err.message);
    }
  }
  return pending.length;
};

// ---------- Instagram (Instagram API with Instagram Login) ----------

const instagramConfigured = () =>
  !!(process.env.INSTAGRAM_APP_ID && process.env.INSTAGRAM_APP_SECRET && process.env.INSTAGRAM_REDIRECT_URI);

/** URL that sends the artist to Instagram to approve the connection. */
const instagramAuthUrl = (userId) => {
  if (!instagramConfigured()) throw new Error("Instagram login is not set up on this server");
  const state = jwt.sign({ uid: userId, purpose: "instagram" }, process.env.JWT_SECRET, { expiresIn: "15m" });
  const q = new URLSearchParams({
    client_id: process.env.INSTAGRAM_APP_ID,
    redirect_uri: process.env.INSTAGRAM_REDIRECT_URI,
    response_type: "code",
    scope: "instagram_business_basic",
    state,
  });
  return `https://www.instagram.com/oauth/authorize?${q}`;
};

const fetchJson = async (url, opts) => {
  const res = await fetch(url, opts);
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.error) throw new Error(body.error_message || body.error?.message || `Instagram error ${res.status}`);
  return body;
};

/**
 * Finish the Instagram connection: exchange the code, read the profile and recent posts,
 * fingerprint the posts (to match against the portfolio), then re-run verification.
 * The access token is used once and never stored.
 */
const linkInstagram = async (code, state) => {
  const { uid, purpose } = jwt.verify(state, process.env.JWT_SECRET);
  if (purpose !== "instagram") throw new Error("Invalid state");

  const form = new URLSearchParams({
    client_id: process.env.INSTAGRAM_APP_ID,
    client_secret: process.env.INSTAGRAM_APP_SECRET,
    grant_type: "authorization_code",
    redirect_uri: process.env.INSTAGRAM_REDIRECT_URI,
    code,
  });
  const tokenRes = await fetchJson("https://api.instagram.com/oauth/access_token", { method: "POST", body: form });
  const token = tokenRes.access_token || tokenRes.data?.[0]?.access_token;
  if (!token) throw new Error("Instagram did not return an access token");

  const me = await fetchJson(`${IG_GRAPH()}/me?fields=user_id,username,account_type,media_count&access_token=${encodeURIComponent(token)}`);
  const igId = String(me.user_id || me.id);
  const taken = await prisma.user.findFirst({ where: { instagramUserId: igId, userid: { not: uid } } });
  if (taken) throw new Error("This Instagram account is already connected to another ArtistryHub artist");

  const media = await fetchJson(
    `${IG_GRAPH()}/me/media?fields=id,media_type,media_url,thumbnail_url,permalink,timestamp&limit=50&access_token=${encodeURIComponent(token)}`
  );
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ah-ig-"));
  const hashes = [];
  for (const m of (media.data || []).slice(0, 50)) {
    const url = m.media_type === "VIDEO" ? m.thumbnail_url : m.media_url;
    if (!url) continue;
    try {
      const r = await fetch(url);
      if (!r.ok) continue;
      const file = path.join(tmp, `${m.id}.img`);
      fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
      hashes.push({ ...(await computeHashes(file)), permalink: m.permalink, timestamp: m.timestamp });
    } catch {
      // skip posts that can't be downloaded
    }
  }
  fs.rmSync(tmp, { recursive: true, force: true });

  const user = await prisma.user.findUnique({ where: { userid: uid } });
  const report = { ...(user.verificationReport || {}), instagram: { username: me.username, mediaCount: me.media_count, accountType: me.account_type, hashes } };
  await prisma.user.update({
    where: { userid: uid },
    data: {
      instagramUsername: me.username,
      instagramUserId: igId,
      instagramLinkedAt: new Date(),
      verificationReport: report,
    },
  });
  // Re-check with the new proof; an admin's earlier decision is kept
  const result = await verifyArtist(uid, { force: user.verificationStatus === "NEEDS_REVIEW" });
  return { userId: uid, username: me.username, postsChecked: hashes.length, result };
};

// ---------- Bio-code method (any site) ----------

const requestSocialCode = async (userId, url) => {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error("Please enter a full link, e.g. https://www.behance.net/yourname");
  }
  if (!/^https?:$/.test(parsed.protocol)) throw new Error("The link must start with http:// or https://");
  const code = "AH-" + crypto.randomBytes(4).toString("hex").slice(0, 6).toUpperCase();
  await prisma.user.update({
    where: { userid: userId },
    data: { socialProfileUrl: parsed.toString(), socialCode: code, socialVerifiedAt: null },
  });
  return code;
};

module.exports = {
  verifyArtist,
  verifyPendingArtists,
  computeTrust,
  refreshTrust,
  refreshAllTrust,
  weeklyUploadLimit,
  instagramConfigured,
  instagramAuthUrl,
  linkInstagram,
  requestSocialCode,
};