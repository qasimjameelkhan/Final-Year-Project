// Tests ArtRegistry on a throwaway local blockchain (Ganache). No real network or funds needed.
// Run:  npm run chain:test
const assert = require("assert");
const ganache = require("ganache");
const { ethers } = require("ethers");
const artifact = require("../artifacts/ArtRegistry.json");

const ref = (id) => ethers.keccak256(ethers.toUtf8Bytes(`artistryhub:user:${id}`));
const fileHash = (s) => ethers.sha256(ethers.toUtf8Bytes(s));

async function expectRevert(promise, errorName, iface) {
  try {
    await promise;
  } catch (err) {
    let data = err?.data || err?.info?.error?.data || err?.error?.data;
    if (data && typeof data === "object") data = data.result || data.data;
    const parsed = err?.revert || (data ? iface.parseError(data) : null);
    assert.strictEqual(parsed?.name, errorName, `expected ${errorName}, got ${parsed?.name || err.message}`);
    return;
  }
  assert.fail(`expected revert ${errorName}`);
}

async function main() {
  const provider = new ethers.BrowserProvider(
    ganache.provider({ logging: { quiet: true }, wallet: { totalAccounts: 2 } })
  );
  const admin = await provider.getSigner(0);
  const stranger = await provider.getSigner(1);

  const contract = await new ethers.ContractFactory(artifact.abi, artifact.bytecode, admin).deploy();
  await contract.waitForDeployment();
  const iface = contract.interface;
  let passed = 0;
  const ok = (name) => console.log(`  \u2713 ${name}`) || passed++;

  const h1 = fileHash("sunset.png");
  await (await contract.registerArtwork(h1, 0xf0f0f0f00f0f0f0fn, 7, ref(1))).wait();
  const [exists, art] = await contract.getArtwork(h1);
  assert(exists);
  assert.strictEqual(art.artistRef, ref(1));
  assert.strictEqual(art.currentOwnerRef, ref(1));
  assert.strictEqual(art.perceptualHash, 0xf0f0f0f00f0f0f0fn);
  assert.strictEqual(Number(art.artId), 7);
  assert.strictEqual(await contract.latestHashForArt(7), h1);
  assert.strictEqual(await contract.totalArtworks(), 1n);
  ok("registers an artwork with artist, fingerprint and timestamp");

  await expectRevert(contract.registerArtwork(h1, 1n, 8, ref(2)), "AlreadyRegistered", iface);
  ok("rejects a second registration of the same file (first uploader keeps the record)");

  await expectRevert(contract.connect(stranger).registerArtwork(fileHash("x"), 1n, 9, ref(3)), "NotAdmin", iface);
  ok("only the platform wallet can write records");

  await (await contract.recordSale(h1, ref(5))).wait();
  await (await contract.recordSale(h1, ref(6))).wait();
  const [, afterSales] = await contract.getArtwork(h1);
  const sales = await contract.getSales(h1);
  assert.strictEqual(afterSales.currentOwnerRef, ref(6));
  assert.strictEqual(Number(afterSales.saleCount), 2);
  assert.deepStrictEqual(
    sales.map((s) => [s.fromRef, s.toRef]),
    [[ref(1), ref(5)], [ref(5), ref(6)]]
  );
  ok("records sales and keeps the full ownership history");

  await expectRevert(contract.recordSale(fileHash("unknown"), ref(5)), "NotRegistered", iface);
  ok("refuses to record a sale for an unregistered artwork");

  const [missing] = await contract.getArtwork(fileHash("never-uploaded"));
  assert.strictEqual(missing, false);
  ok("reports unknown files as not registered");

  await expectRevert(contract.registerArtwork(ethers.ZeroHash, 1n, 1, ref(1)), "InvalidInput", iface);
  ok("rejects empty hashes");

  // --- Disputes ---
  const stolen = fileHash("stolen.png");
  await (await contract.registerArtwork(stolen, 42n, 20, ref(9))).wait(); // thief uploads first
  await (await contract.flagDisputed(stolen, true)).wait();
  let [, s1] = await contract.getArtwork(stolen);
  assert.strictEqual(s1.disputed, true);
  await expectRevert(contract.recordSale(stolen, ref(5)), "ArtworkLocked", iface);
  ok("a disputed artwork cannot be sold");

  await (await contract.flagDisputed(stolen, false)).wait();
  [, s1] = await contract.getArtwork(stolen);
  assert.strictEqual(s1.disputed, false);
  ok("a dismissed dispute unlocks the artwork");

  const registeredAt = s1.registeredAt;
  await (await contract.recordSale(stolen, ref(8))).wait(); // sold before the theft was proven
  await (await contract.flagDisputed(stolen, true)).wait();
  await (await contract.reassignAuthor(stolen, ref(2))).wait(); // real artist proven
  const [, fixed] = await contract.getArtwork(stolen);
  assert.strictEqual(fixed.artistRef, ref(2));
  assert.strictEqual(fixed.currentOwnerRef, ref(2));
  assert.strictEqual(fixed.disputed, false);
  assert.strictEqual(fixed.revoked, false);
  assert.strictEqual(Number(fixed.corrections), 1);
  assert(fixed.correctedAt >= fixed.registeredAt);
  assert.strictEqual(fixed.registeredAt, registeredAt);
  assert.strictEqual((await contract.getSales(stolen)).length, 1);
  const logs = await contract.queryFilter(contract.filters.AuthorshipCorrected(stolen));
  assert.strictEqual(logs[0].args.oldArtistRef, ref(9));
  ok("an upheld dispute moves authorship to the real artist and keeps the public history");

  const other = fileHash("other-stolen.png");
  await (await contract.registerArtwork(other, 7n, 21, ref(9))).wait();
  await (await contract.revokeArtwork(other, "STOLEN")).wait();
  const [stillExists, revoked] = await contract.getArtwork(other);
  assert(stillExists && revoked.revoked);
  await expectRevert(contract.recordSale(other, ref(5)), "ArtworkLocked", iface);
  await expectRevert(contract.connect(stranger).revokeArtwork(h1, "x"), "NotAdmin", iface);
  await expectRevert(contract.flagDisputed(fileHash("nope"), true), "NotRegistered", iface);
  ok("revoked artworks stay on record, are labelled, and cannot be sold");

  console.log(`\n${passed} tests passed`);
}

main().catch((err) => {
  console.error("\u2717", err.message);
  process.exit(1);
});
