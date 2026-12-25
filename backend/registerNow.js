// Register every LIVE or SOLD artwork that isn't on the blockchain yet.
// The server also does this by itself every hour; this just does it now.
//   node registerNow.js
require("dotenv").config();
const { retryFailedRegistrations } = require("./utils/automation");

(async () => {
  if (process.env.BLOCKCHAIN_ENABLED !== "true") {
    console.log("Blockchain is switched off. Set BLOCKCHAIN_ENABLED=true in .env first.");
    process.exit(0);
  }
  let total = 0;
  // 25 artworks per round; keep going until nothing new gets registered
  for (let round = 0; round < 20; round++) {
    const n = await retryFailedRegistrations();
    total += n;
    if (n === 0) break;
  }
  console.log(`Done: ${total} artwork(s) registered on the blockchain.`);
  process.exit(0);
})().catch((e) => {
  console.error("Error:", e.message);
  process.exit(1);
});