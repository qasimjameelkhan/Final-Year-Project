# Blockchain Proof of Authorship

ArtistryHub records every approved artwork on a public blockchain. Each record holds
the artwork's digital fingerprint, an anonymous reference to the artist, and the time
it was registered. Nobody can change a record once it is written, including us, so it
is permanent proof of who uploaded an artwork first. Every sale is recorded too,
which builds an ownership history (provenance) for each piece.

## How it works

```
Artist uploads art ──> duplicate check (Python, image hashing)
                          │
                          ├─ duplicate ──> REJECTED (as before)
                          │
                          └─ original ──> LIVE ──> registerArtwork() on-chain
                                                    • SHA-256 of the file
                                                    • 64-bit perceptual image hash
                                                    • anonymous artist reference
                                                    • block timestamp

Buyer purchases art ──> SOLD ──> recordSale() on-chain (owner changes, history grows)

Anyone ──> /verify page ──> upload an image ──> "registered original", "looks similar to …", or "not registered"
Art page ──> "Proof of Authorship" certificate with a link to the blockchain explorer
```

- **Contract:** `contracts/ArtRegistry.sol` (Solidity 0.8.24)
- **Backend service:** `utils/blockchain.js` (ethers.js v6)
- **API:**
  - `GET  /api/v1/arts/certificate/:id`: on-chain certificate for an artwork (public)
  - `POST /api/v1/arts/verify`: upload an image (`file` field) to check it (public)
  - `POST /api/v1/admin/arts/:id/register-chain`: retry a failed registration (admin only)
- **Frontend:** `BlockchainCertificate.js` on the art page, plus the `/verify` page

**Design choices**

- **Artists and buyers need no crypto wallet.** The platform's wallet writes the records, and that wallet is the only account allowed to.
- **No personal data on-chain.** People are stored as `keccak256(salt + user id)`.
- **The blockchain is optional.** When `BLOCKCHAIN_ENABLED` isn't `true`, the app behaves exactly as it did before.
- **Uploads are never slowed down.** Blockchain writes run in the background and are queued, so the wallet's transactions never clash.

## Setup (free, on the Polygon Amoy testnet)

1. **Install the new packages**
   ```
   cd backend
   npm install
   ```
2. **Update the database**
   ```
   npx prisma migrate dev
   npx prisma generate
   ```
3. **Create a new wallet just for the platform** in MetaMask (Add account). Never use a wallet that holds real money.
   - Add the Amoy network: chain ID `80002`, RPC `https://polygon-amoy.drpc.org`, currency `POL`, explorer `https://amoy.polygonscan.com`.
   - Get free test POL from https://faucet.polygon.technology.
   - Export the account's private key (Account details → Show private key).
4. **Add these to `backend/.env`** (see `.env.example`):
   ```
   BLOCKCHAIN_RPC_URL=https://polygon-amoy.drpc.org
   BLOCKCHAIN_PRIVATE_KEY=0x...your test wallet key...
   BLOCKCHAIN_EXPLORER_URL=https://amoy.polygonscan.com
   BLOCKCHAIN_REF_SALT=pick-any-random-text
   ```
5. **Deploy the contract**
   ```
   npm run chain:deploy
   ```
   Copy the printed `BLOCKCHAIN_CONTRACT_ADDRESS=0x...` line into `.env`, then add
   `BLOCKCHAIN_ENABLED=true`.
6. **Restart the backend** with `npm run dev`. Upload an artwork. Once it's approved, open its page to see the certificate.

## Developer commands

| Command | What it does |
|---|---|
| `npm run chain:compile` | Recompile the contract after editing it (writes `artifacts/ArtRegistry.json`) |
| `npm run chain:test` | Run the contract tests on a throwaway local blockchain (no internet needed) |
| `npm run chain:deploy` | Deploy to the network in `BLOCKCHAIN_RPC_URL` |

## Disputes on-chain

| Function | Used when | Effect |
|---|---|---|
| `flagDisputed(hash, true/false)` | A claim is opened or dismissed | Sales are blocked while it's flagged |
| `reassignAuthor(hash, newRef)` | A claim is upheld | The author becomes the real artist, `correctedAt` is set, and an `AuthorshipCorrected` event is emitted |
| `revokeArtwork(hash, reason)` | Available to admins | Marks a record as stolen while keeping it public |

See [../AUTHORSHIP_PROTECTION.md](../AUTHORSHIP_PROTECTION.md) for the full process.

## Ideas to extend it

- Mint an NFT certificate (ERC-721) for each sale so buyers hold the certificate in their own wallet.
- Pay automatic royalties to the original artist on every resale (ERC-2981).
- Let artists connect their own wallet and sign the registration themselves.
- Use the on-chain history as the trusted record behind a digital twin of a physical artwork.
