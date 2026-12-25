// ArtistryHub recommendation engine: a hybrid recommender that combines
//
//  1. Content-based filtering: artworks are compared by what they look like
//     (colour palette, brightness, saturation, visual complexity) and what they
//     are about (title, description and category, using TF-IDF), plus price.
//  2. Collaborative filtering: "people who viewed / carted / bought this also
//     liked..." from buyers' interactions (item-to-item co-occurrence).
//  3. Popularity and freshness, used for new visitors (cold start).
//
// Features are computed once per artwork and stored in Arts.features.
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");
const { PrismaClient, artStatus } = require("@prisma/client");

const prisma = new PrismaClient();
const ARTS_DIR = path.join(__dirname, "..", "Arts");
const FEATURE_VERSION = 1;

const INTERACTION_WEIGHT = { VIEW: 1, CART: 3, PURCHASE: 5 };
const HISTORY_HALF_LIFE_DAYS = 14;

// ---------- Feature extraction ----------

const HUE_BINS = 12;

/** Visual features of an image: colour palette + tone + complexity. */
const imageFeatures = async (filePath) => {
  const { data, info } = await sharp(filePath)
    .resize(64, 64, { fit: "inside" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const hue = new Array(HUE_BINS).fill(0);
  const bright = [0, 0, 0, 0];
  const sat = [0, 0, 0, 0];
  const pixels = info.width * info.height;
  const gray = new Float32Array(pixels);

  for (let i = 0; i < pixels; i++) {
    const r = data[i * 3] / 255;
    const g = data[i * 3 + 1] / 255;
    const b = data[i * 3 + 2] / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const d = max - min;
    const s = max === 0 ? 0 : d / max;
    let h = 0;
    if (d > 0) {
      if (max === r) h = ((g - b) / d) % 6;
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h = (h * 60 + 360) % 360;
    }
    hue[Math.floor(h / (360 / HUE_BINS)) % HUE_BINS] += s; // grey pixels don't count as a colour
    bright[Math.min(3, Math.floor(max * 4))] += 1;
    sat[Math.min(3, Math.floor(s * 4))] += 1;
    gray[i] = 0.299 * r + 0.587 * g + 0.114 * b;
  }

  // Visual complexity: average edge strength (busy vs. minimal artworks)
  let edges = 0;
  for (let y = 1; y < info.height - 1; y++) {
    for (let x = 1; x < info.width - 1; x++) {
      const i = y * info.width + x;
      edges += Math.abs(gray[i - 1] - gray[i + 1]) + Math.abs(gray[i - info.width] - gray[i + info.width]);
    }
  }
  const complexity = Math.min(1, edges / ((info.width - 2) * (info.height - 2)) / 0.5);

  const norm = (arr) => {
    const total = arr.reduce((a, b) => a + b, 0) || 1;
    return arr.map((v) => +(v / total).toFixed(4));
  };
  return { hue: norm(hue), bright: norm(bright), sat: norm(sat), complexity: +complexity.toFixed(4) };
};

const STOP = new Set(
  "a an the and or of in on at to for with by from is are was this that my your our art artwork painting piece".split(" ")
);
const tokenize = (text) =>
  String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w));

/** Compute and store features for one artwork (no-op if already up to date). */
const ensureFeatures = async (art) => {
  if (art.features?.v === FEATURE_VERSION) return art;
  const file = path.join(ARTS_DIR, String(art.image || "").replace(/["\\]/g, ""));
  if (!art.image || !fs.existsSync(file)) return art;
  const visual = await imageFeatures(file);
  const features = {
    v: FEATURE_VERSION,
    ...visual,
    tokens: tokenize(`${art.title} ${art.title} ${art.description} ${art.category}`),
  };
  return prisma.arts.update({ where: { id: art.id }, data: { features } });
};

// ---------- Similarity ----------

const cosine = (a, b) => {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
};

/** TF-IDF vectors for every artwork's text, built from the whole catalogue. */
const buildTfidf = (arts) => {
  const df = new Map();
  for (const a of arts) for (const t of new Set(a.features?.tokens || [])) df.set(t, (df.get(t) || 0) + 1);
  const n = arts.length || 1;
  const vectors = new Map();
  for (const a of arts) {
    const tf = new Map();
    for (const t of a.features?.tokens || []) tf.set(t, (tf.get(t) || 0) + 1);
    const vec = new Map();
    let norm = 0;
    for (const [t, c] of tf) {
      const w = c * Math.log(1 + n / (df.get(t) || 1));
      vec.set(t, w);
      norm += w * w;
    }
    norm = Math.sqrt(norm) || 1;
    for (const [t, w] of vec) vec.set(t, w / norm);
    vectors.set(a.id, vec);
  }
  return vectors;
};

const textSimilarity = (va, vb) => {
  if (!va || !vb) return 0;
  let s = 0;
  for (const [t, w] of va) if (vb.has(t)) s += w * vb.get(t);
  return s;
};

/** 0..1 similarity between two artworks based on content alone. */
const contentSimilarity = (a, b, tfidf) => {
  const fa = a.features;
  const fb = b.features;
  if (!fa || !fb) return a.category === b.category ? 0.3 : 0;
  const colour = cosine(fa.hue, fb.hue) * 0.6 + cosine(fa.bright, fb.bright) * 0.25 + cosine(fa.sat, fb.sat) * 0.15;
  const complexity = 1 - Math.abs(fa.complexity - fb.complexity);
  const text = textSimilarity(tfidf.get(a.id), tfidf.get(b.id));
  const category = a.category && a.category === b.category ? 1 : 0;
  const price = 1 - Math.min(1, Math.abs(Math.log((a.price || 1) / (b.price || 1))) / Math.log(10));
  return 0.4 * colour + 0.1 * complexity + 0.2 * text + 0.2 * category + 0.1 * price;
};

/** Item-to-item collaborative scores: how strongly artworks co-occur in users' histories. */
const buildCoOccurrence = (interactions) => {
  const byUser = new Map();
  for (const it of interactions) {
    const m = byUser.get(it.userId) || new Map();
    m.set(it.artId, Math.max(m.get(it.artId) || 0, INTERACTION_WEIGHT[it.type]));
    byUser.set(it.userId, m);
  }
  const itemTotals = new Map();
  const pairs = new Map(); // "a:b" -> weight
  for (const items of byUser.values()) {
    const list = [...items.entries()];
    for (const [id, w] of list) itemTotals.set(id, (itemTotals.get(id) || 0) + w);
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const [a, wa] = list[i];
        const [b, wb] = list[j];
        const key = a < b ? `${a}:${b}` : `${b}:${a}`;
        pairs.set(key, (pairs.get(key) || 0) + Math.min(wa, wb));
      }
    }
  }
  return (a, b) => {
    const key = a < b ? `${a}:${b}` : `${b}:${a}`;
    const co = pairs.get(key);
    if (!co) return 0;
    return co / Math.sqrt((itemTotals.get(a) || 1) * (itemTotals.get(b) || 1));
  };
};

// ---------- Shared data loading ----------

const loadCatalogue = async () => {
  let arts = await prisma.arts.findMany({
    where: { status: { in: [artStatus.LIVE, artStatus.SOLD] } },
    include: { user: { select: { userid: true, username: true, images: true, trustLevel: true } } },
  });
  arts = await Promise.all(
    arts.map(async (a) => {
      try {
        const updated = await ensureFeatures(a);
        return { ...a, features: updated.features };
      } catch {
        return a;
      }
    })
  );
  const since = new Date(Date.now() - 180 * 24 * 60 * 60 * 1000);
  const interactions = await prisma.artInteraction.findMany({ where: { createdAt: { gte: since } } });

  // popularity: weighted interactions in the last 30 days, scaled 0..1
  const recent = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const pop = new Map();
  for (const it of interactions) {
    if (it.createdAt.getTime() >= recent) pop.set(it.artId, (pop.get(it.artId) || 0) + INTERACTION_WEIGHT[it.type]);
  }
  const maxPop = Math.max(1, ...pop.values());
  const popularity = (id) => Math.log(1 + (pop.get(id) || 0)) / Math.log(1 + maxPop);
  const freshness = (a) => Math.exp(-(Date.now() - new Date(a.createdAt).getTime()) / (30 * 24 * 60 * 60 * 1000));

  return {
    arts,
    byId: new Map(arts.map((a) => [a.id, a])),
    tfidf: buildTfidf(arts),
    coScore: buildCoOccurrence(interactions),
    popularity,
    freshness,
    interactions,
  };
};

/** Prefer variety: at most `perArtist` artworks from the same artist. */
const diversify = (ranked, k, perArtist = 2) => {
  const counts = new Map();
  const out = [];
  for (const r of ranked) {
    const c = counts.get(r.art.userId) || 0;
    if (c >= perArtist) continue;
    counts.set(r.art.userId, c + 1);
    out.push(r);
    if (out.length === k) break;
  }
  return out;
};

const shape = (r) => ({
  ...r.art,
  features: undefined,
  recommendationScore: +r.score.toFixed(3),
  reason: r.reason,
});

// ---------- Public API ----------

/** Artworks similar to `artId` ("You may also like"). Only LIVE ones are returned. */
const similarArts = async (artId, k = 6) => {
  const cat = await loadCatalogue();
  let target = cat.byId.get(artId);
  if (!target) {
    const raw = await prisma.arts.findUnique({ where: { id: artId } });
    if (!raw) return [];
    target = { ...raw, features: (await ensureFeatures(raw)).features };
  }
  const tfidf = cat.tfidf.has(target.id) ? cat.tfidf : buildTfidf([...cat.arts, target]);

  const ranked = cat.arts
    .filter((a) => a.id !== target.id && a.status === artStatus.LIVE)
    .map((a) => {
      const content = contentSimilarity(target, a, tfidf);
      const collab = cat.coScore(target.id, a.id);
      const score = 0.65 * content + 0.3 * Math.min(1, collab) + 0.05 * cat.popularity(a.id);
      return { art: a, score, reason: collab > 0.2 ? "Buyers who liked this also liked" : "Similar style" };
    })
    .sort((x, y) => y.score - x.score);

  return diversify(ranked, k).map(shape);
};

/**
 * Personalised picks for a user, from what they viewed, carted and bought (recent
 * activity counts more). New visitors get trending + fresh artworks.
 */
const recommendForUser = async (userId, k = 8) => {
  const cat = await loadCatalogue();
  const history = userId ? cat.interactions.filter((i) => i.userId === userId) : [];

  // weight of each artwork in the user's taste profile
  const profile = new Map();
  const now = Date.now();
  for (const it of history) {
    const ageDays = (now - it.createdAt.getTime()) / (24 * 60 * 60 * 1000);
    const w = INTERACTION_WEIGHT[it.type] * Math.pow(0.5, ageDays / HISTORY_HALF_LIFE_DAYS);
    profile.set(it.artId, (profile.get(it.artId) || 0) + w);
  }
  const bought = new Set(history.filter((i) => i.type === "PURCHASE").map((i) => i.artId));
  const candidates = cat.arts.filter((a) => a.status === artStatus.LIVE && a.userId !== userId && !bought.has(a.id));

  if (!profile.size) {
    const ranked = candidates
      .map((a) => ({ art: a, score: 0.7 * cat.popularity(a.id) + 0.3 * cat.freshness(a), reason: "Trending now" }))
      .sort((x, y) => y.score - x.score);
    return { personalized: false, items: diversify(ranked, k).map(shape) };
  }

  const totalWeight = [...profile.values()].reduce((a, b) => a + b, 0);
  const profileArts = [...profile.entries()].map(([id, w]) => [cat.byId.get(id), w]).filter(([a]) => a);

  const ranked = candidates
    .map((a) => {
      let content = 0;
      let collab = 0;
      for (const [p, w] of profileArts) {
        if (p.id === a.id) continue;
        content += (w / totalWeight) * contentSimilarity(p, a, cat.tfidf);
        collab += (w / totalWeight) * cat.coScore(p.id, a.id);
      }
      const seen = profile.has(a.id) ? 0.85 : 1; // slightly prefer things they haven't seen
      const score = seen * (0.55 * content + 0.35 * Math.min(1, collab) + 0.1 * cat.popularity(a.id));
      return { art: a, score, reason: collab > content ? "Popular with buyers like you" : "Based on your taste" };
    })
    .sort((x, y) => y.score - x.score);

  return { personalized: true, items: diversify(ranked, k).map(shape) };
};

/** Record that a user viewed / carted / bought an artwork (never throws). */
const trackInteraction = async (userId, artId, type) => {
  if (!userId || !artId) return;
  try {
    if (type === "VIEW") {
      // one view per user per artwork per hour is enough
      const recent = await prisma.artInteraction.findFirst({
        where: { userId, artId, type, createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } },
      });
      if (recent) return;
    }
    await prisma.artInteraction.create({ data: { userId, artId, type } });
  } catch (err) {
    console.error("[recommender] could not track interaction:", err.message);
  }
};

module.exports = {
  similarArts,
  recommendForUser,
  trackInteraction,
  ensureFeatures,
  imageFeatures,
  contentSimilarity,
  buildTfidf,
};
