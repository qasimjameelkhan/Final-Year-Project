// Blockchain proof-of-authorship service for ArtistryHub.
//
// - registerArtOnChain(artId): records an approved artwork's fingerprint on-chain
// - recordSaleOnChain(artId, buyerId): records a change of ownership
// - getCertificate(artId): reads the on-chain record (for the certificate on the art page)
// - verifyImageFile(filePath): checks whether an image file is registered, and by whom
// - flagDisputeOnChain / revokeOnChain / reassignAuthorOnChain: dispute outcomes
//
// Everything is optional: if BLOCKCHAIN_ENABLED is not "true" the app works exactly as before.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const sharp = require("sharp");
const { ethers } = require("ethers");
const { PrismaClient } = require("@prisma/client");
const artifact = require("../blockchain/artifacts/ArtRegistry.json");

const prisma = new PrismaClient();
const ARTS_DIR = path.join(__dirname, "..", "Arts");

const isEnabled = () =>
  process.env.BLOCKCHAIN_ENABLED === "true" &&
  !!process.env.BLOCKCHAIN_RPC_URL &&
  !!process.env.BLOCKCHAIN_PRIVATE_KEY &&
  !!process.env.BLOCKCHAIN_CONTRACT_ADDRESS;

let contract = null;
const getContract = () => {
  if (!contract) {
    // cacheTimeout -1: always ask the node for the latest nonce, so back-to-back
    // transactions never reuse a stale one
    const provider = new ethers.JsonRpcProvider(process.env.BLOCKCHAIN_RPC_URL, undefined, { cacheTimeout: -1 });
    const wallet = new ethers.Wallet(process.env.BLOCKCHAIN_PRIVATE_KEY, provider);
    contract = new ethers.Contract(process.env.BLOCKCHAIN_CONTRACT_ADDRESS, artifact.abi, wallet);
  }
  return contract;
};

// Send transactions one at a time so the wallet's nonce never clashes.
let txQueue = Promise.resolve();
const enqueue = (job) => {
  const run = txQueue.then(job, job);
  txQueue = run.catch(() => {});
  return run;
};

// ---------- Fingerprints ----------

/** SHA-256 of the exact file bytes, as 0x-prefixed bytes32. */
const sha256File = (filePath) =>
  "0x" + crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");

/**
 * 64-bit perceptual "average hash" (same idea as Python imagehash.average_hash):
 * shrink to 8x8 grayscale, then each bit = pixel brighter than the average.
 * Similar-looking images get similar hashes even after resizing or recompressing.
 */
const averageHash = async (filePath) => {
  const pixels = await sharp(filePath)
    .grayscale()
    .resize(8, 8, { fit: "fill" })
    .raw()
    .toBuffer();
  const avg = pixels.reduce((sum, p) => sum + p, 0) / pixels.length;
  let hash = 0n;
  for (const p of pixels) hash = (hash << 1n) | (p > avg ? 1n : 0n);
  return hash; // BigInt that fits in uint64
};

/** Number of differing bits between two 64-bit hashes (0 = identical look). */
const hammingDistance = (a, b) => {
  let x = BigInt(a) ^ BigInt(b);
  let count = 0;
  while (x) {
    count += Number(x & 1n);
    x >>= 1n;
  }
  return count;
};

/** Anonymous on-chain reference for a platform user (no personal data on-chain). */
const userRef = (userId) =>
  ethers.keccak256(
    ethers.toUtf8Bytes(`${process.env.BLOCKCHAIN_REF_SALT || "artistryhub"}:user:${userId}`)
  );

const explorerTxUrl = (txHash) =>
  process.env.BLOCKCHAIN_EXPLORER_URL && txHash
    ? `${process.env.BLOCKCHAIN_EXPLORER_URL.replace(/\/$/, "")}/tx/${txHash}`
    : null;

const decodeChainError = (err) => {
  if (err?.revert?.name) return err.revert;
  let data = err?.data || err?.info?.error?.data || err?.error?.data;
  if (data && typeof data === "object") data = data.result || data.data;
  if (typeof data === "string") {
    try {
      return getContract().interface.parseError(data);
    } catch (_) {}
  }
  return null;
};

// ---------- Write operations ----------

/** Register an approved artwork. Safe to call more than once. */
const registerArtOnChain = (artId) =>
  enqueue(async () => {
    if (!isEnabled()) return null;
    const art = await prisma.arts.findUnique({ where: { id: artId } });
    if (!art || !art.image) return null;
    if (art.chainStatus === "REGISTERED") return art;

    const filePath = path.join(ARTS_DIR, String(art.image).replace(/["\\]/g, ""));
    const fileHash = sha256File(filePath);
    const pHash = await averageHash(filePath);

    await prisma.arts.update({
      where: { id: artId },
      data: { fileHash, perceptualHash: pHash.toString(16).padStart(16, "0"), chainStatus: "PENDING" },
    });

    try {
      const tx = await getContract().registerArtwork(fileHash, pHash, artId, userRef(art.userId));
      const receipt = await tx.wait();
      const block = await receipt.getBlock();
      console.log(`[blockchain] Art ${artId} registered in tx ${receipt.hash}`);
      return prisma.arts.update({
        where: { id: artId },
        data: {
          chainStatus: "REGISTERED",
          chainTxHash: receipt.hash,
          chainRegisteredAt: new Date(block.timestamp * 1000),
        },
      });
    } catch (err) {
      const decoded = decodeChainError(err);
      if (decoded?.name === "AlreadyRegistered") {
        // Same artist re-listing the exact same file: link to their existing record.
        const record = await readRecord(fileHash);
        if (record && record.artistRef === userRef(art.userId)) {
          const original = await prisma.arts.findFirst({
            where: { fileHash, chainStatus: { in: ["REGISTERED", "TRANSFERRED"] }, id: { not: artId } },
            orderBy: { id: "asc" },
          });
          return prisma.arts.update({
            where: { id: artId },
            data: {
              chainStatus: "REGISTERED",
              chainTxHash: original?.chainTxHash || null,
              chainRegisteredAt: record.registeredAt,
            },
          });
        }
      }
      console.error(`[blockchain] Could not register art ${artId}:`, decoded?.name || err.message);
      await prisma.arts.update({
        where: { id: artId },
        data: { chainStatus: decoded?.name === "AlreadyRegistered" ? "ALREADY_REGISTERED" : "FAILED" },
      });
      return null;
    }
  });

/** Record a sale (ownership transfer) for an artwork that is registered on-chain. */
const recordSaleOnChain = (artId, buyerId) =>
  enqueue(async () => {
    if (!isEnabled()) return null;
    const art = await prisma.arts.findUnique({ where: { id: artId } });
    if (!art || art.chainStatus !== "REGISTERED" || !art.fileHash) return null;
    try {
      const tx = await getContract().recordSale(art.fileHash, userRef(buyerId));
      const receipt = await tx.wait();
      console.log(`[blockchain] Sale of art ${artId} recorded in tx ${receipt.hash}`);
      return receipt.hash;
    } catch (err) {
      console.error(`[blockchain] Could not record sale of art ${artId}:`, decodeChainError(err)?.name || err.message);
      return null;
    }
  });

/** Freeze (or unfreeze) an artwork's on-chain record while a dispute is reviewed. */
const flagDisputeOnChain = (artId, disputed) =>
  sendForArt(artId, "flagDisputed", (art) => [art.fileHash, disputed]);

/** Mark an artwork's on-chain record as stolen. The record stays public, labelled as revoked. */
const revokeOnChain = (artId, reason = "STOLEN") =>
  sendForArt(artId, "revokeArtwork", (art) => [art.fileHash, reason], { chainStatus: "REVOKED" });

/**
 * Give the on-chain record of `artId` to the real artist (`newUserId`).
 * Returns the transaction hash, or null if it couldn't be done.
 */
const reassignAuthorOnChain = (artId, newUserId) =>
  sendForArt(artId, "reassignAuthor", (art) => [art.fileHash, userRef(newUserId)]);

// Shared helper: send one admin transaction about an artwork that is registered on-chain.
const sendForArt = (artId, method, argsFor, dbUpdate) =>
  enqueue(async () => {
    if (!isEnabled()) return null;
    const art = await prisma.arts.findUnique({ where: { id: artId } });
    if (!art || !art.fileHash || !["REGISTERED", "REVOKED"].includes(art.chainStatus)) return null;
    try {
      const tx = await getContract()[method](...argsFor(art));
      const receipt = await tx.wait();
      console.log(`[blockchain] ${method} for art ${artId} in tx ${receipt.hash}`);
      if (dbUpdate) await prisma.arts.update({ where: { id: artId }, data: dbUpdate });
      return receipt.hash;
    } catch (err) {
      console.error(`[blockchain] ${method} failed for art ${artId}:`, decodeChainError(err)?.name || err.message);
      return null;
    }
  });

// ---------- Read operations (free, no transaction) ----------

const readRecord = async (fileHash) => {
  const [exists, a] = await getContract().getArtwork(fileHash);
  if (!exists) return null;
  const sales = await getContract().getSales(fileHash);
  return {
    fileHash,
    artId: Number(a.artId),
    artistRef: a.artistRef,
    currentOwnerRef: a.currentOwnerRef,
    perceptualHash: a.perceptualHash.toString(16).padStart(16, "0"),
    registeredAt: new Date(Number(a.registeredAt) * 1000),
    saleCount: Number(a.saleCount),
    disputed: a.disputed,
    revoked: a.revoked,
    corrections: Number(a.corrections),
    correctedAt: a.correctedAt ? new Date(Number(a.correctedAt) * 1000) : null,
    sales: sales.map((s) => ({
      fromRef: s.fromRef,
      toRef: s.toRef,
      timestamp: new Date(Number(s.timestamp) * 1000),
    })),
  };
};

/** Certificate data for one artwork, read live from the blockchain. */
const getCertificate = async (artId) => {
  const art = await prisma.arts.findUnique({ where: { id: artId }, include: { user: true } });
  if (!art) return null;
  const base = {
    artId: art.id,
    title: art.title,
    artist: art.user?.username,
    status: art.chainStatus || "NOT_REGISTERED",
    listingStatus: art.status,
    authorshipCorrected: art.authorshipCorrected,
    txHash: art.chainTxHash,
    explorerUrl: explorerTxUrl(art.chainTxHash),
    contractAddress: process.env.BLOCKCHAIN_CONTRACT_ADDRESS || null,
  };
  if (!isEnabled() || !["REGISTERED", "REVOKED"].includes(art.chainStatus) || !art.fileHash) {
    return { ...base, onChain: null };
  }

  const record = await readRecord(art.fileHash);
  return {
    ...base,
    onChain: record && {
      ...record,
      artistMatches: record.artistRef === userRef(art.userId),
      ownerIsArtist: record.currentOwnerRef === record.artistRef,
    },
  };
};

/** Check any image file against the blockchain (exact match). */
const verifyImageFile = async (filePath) => {
  if (!isEnabled()) throw new Error("Blockchain verification is not enabled on this server");
  const fileHash = sha256File(filePath);
  const perceptualHash = (await averageHash(filePath)).toString(16).padStart(16, "0");
  const record = await readRecord(fileHash);

  // Not an exact copy? Look for registered art that it copies: resized, re-saved,
  // mirrored or lightly edited (both fingerprints close), or cropped/zoomed (keypoints).
  let similar = [];
  if (!record) {
    // loaded here, not at the top, because artReview also loads this file
    const { computeHashes, hamming, findCropMatches, EDITED_COPY_MAX, EDITED_WORST_MAX } = require("./artReview");
    const [h, m] = await Promise.all([computeHashes(filePath), computeHashes(filePath, true)]);
    const registered = await prisma.arts.findMany({
      where: { chainStatus: "REGISTERED", perceptualHash: { not: null }, differenceHash: { not: null } },
      select: { id: true, title: true, image: true, perceptualHash: true, differenceHash: true, chainTxHash: true },
    });
    // average of both fingerprints, or 64 (no match) if either one is far off
    const dist = (x, a) => {
      const p = hamming(x.perceptualHash, a.perceptualHash);
      const d = hamming(x.differenceHash, a.differenceHash);
      return Math.max(p, d) <= EDITED_WORST_MAX ? Math.round((p + d) / 2) : 64;
    };
    similar = registered
      .map((a) => ({ ...a, distance: Math.min(dist(h, a), dist(m, a)) }))
      .filter((a) => a.distance <= EDITED_COPY_MAX)
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 5)
      .map((a) => ({
        artId: a.id,
        title: a.title,
        distance: a.distance,
        kind: a.distance <= 5 ? "copy" : "edited",
        explorerUrl: explorerTxUrl(a.chainTxHash),
      }));
    if (!similar.length) {
      const crops = await findCropMatches(filePath, registered.slice(-300));
      similar = crops.slice(0, 3).map((c) => ({
        artId: c.art.id,
        title: c.art.title,
        distance: null,
        kind: "crop",
        explorerUrl: explorerTxUrl(c.art.chainTxHash),
      }));
    }
  }

  return { fileHash, perceptualHash, registered: !!record, record, similar };
};

module.exports = {
  isEnabled,
  registerArtOnChain,
  recordSaleOnChain,
  flagDisputeOnChain,
  revokeOnChain,
  reassignAuthorOnChain,
  getCertificate,
  verifyImageFile,
  // exported for tests
  sha256File,
  averageHash,
  hammingDistance,
  userRef,
};