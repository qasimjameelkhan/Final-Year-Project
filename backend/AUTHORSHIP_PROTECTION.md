# Authorship Protection

How ArtistryHub stops stolen artwork, and what happens when theft slips through.
The blockchain part is described in [blockchain/README.md](blockchain/README.md).

## 1. Every upload is reviewed before it goes live

New uploads start as `DRAFT` and go through `utils/artReview.js`:

| Check | Result | What happens |
|---|---|---|
| Same image as an existing artwork by **another** user (≤5 of 64 bits differ; resized, recompressed, recoloured or mirrored) | `REJECTED` | Uploader gets a strike. Original artist is emailed. Uploader's email includes a "file a claim" link in case it's really theirs. |
| Edited copy (6–12 bits differ; cropped or filtered) | `UNDER_REVIEW` (`EDITED_COPY`) | Admin compares both images side by side. Artist can upload proof. |
| Matches the **same** artist's earlier work | `LIVE` | Treated as a re-listing and linked to the original. |
| Found elsewhere on the web (Google Vision Web Detection) | `UNDER_REVIEW` (`FOUND_ONLINE`) | Artist is emailed and asked for proof of creation. |
| None of the above | `LIVE` | Registered on the blockchain in the artist's name. |

Each image gets two 64-bit fingerprints, an average hash and a difference hash, plus a
mirrored version of the upload, so flipped copies are caught too. Unrelated images
measured 20–33 bits apart in testing, so the thresholds leave a safe margin.

**Known limits:** heavy crops (around 15% or more cut off) and repaints can slip
past image hashing. The web check and authorship claims cover those cases.

## 2. Proof of creation

While an artwork is `UNDER_REVIEW`, the artist can upload up to 5 files (work-in-progress
photos, PSD/Procreate files, the original high-resolution file) and links to earlier posts:
`POST /api/v1/art/:id/proof`. Admins see the proof in **Admin → Artwork Reviews** and choose
Approve, Reject, or Reject + strike.

## 3. Strikes

| Strike | Consequence |
|---|---|
| 1st | Warning email |
| 2nd | No uploads for 30 days |
| 3rd | Account blocked (enforced at login and on every request) |

An upheld claim blocks the thief straight away. If the real artist got a strike because their
own upload was rejected as a "copy", that strike is removed when their claim is upheld.

## 4. Authorship claims (disputes)

Anyone can press **Report stolen artwork** on an artwork page, or **This is my work: file a
claim** on an upload that was rejected as a copy.

1. **Filing:** a claim needs a message (20+ characters) and at least one piece of proof (a file or a link). The listing becomes `DISPUTED`: hidden from browsing, can't be bought or edited, and flagged on the blockchain.
2. **Response:** the uploader is emailed and can respond with their own proof (dashboard → Claims).
3. **Decision:** an admin decides in **Admin → Authorship Claims**.
   - **Dismiss:** the listing goes back to its previous status and the blockchain flag is cleared. The admin can optionally give the claimant a strike for a false claim.
   - **Uphold:**
     - the listing becomes `REMOVED` and the uploader is blocked;
     - if it was sold, the buyer gets the full price back (see below);
     - the on-chain record is reassigned to the real artist, keeping the original timestamp, with a public `AuthorshipCorrected` event;
     - the claimant's own upload goes `LIVE` with a "corrected" certificate.

Nothing is ever deleted from the blockchain. Corrections and revocations are added as
public records, so anyone can see what happened and when.

## 5. Buyer protection: held earnings

When an artwork sells, the seller's share (95%) is held for `EARNINGS_HOLD_DAYS` (14 by default)
instead of going straight to their wallet (`EarningHold` table). An hourly job pays out holds
that are due, but never while the artwork is under dispute. Sellers see pending money on their
Wallet page.

If a claim is upheld for a sold artwork, the buyer is refunded the full price:

- **Earnings still held:** the money comes from the held earnings.
- **Earnings already paid out:** the money is taken back from the seller's wallet, as far as the balance allows. The platform covers any shortfall, which is reported in the response.

## Setup

1. Run `npx prisma migrate dev`, then `npx prisma generate`. This applies `20261220130000_authorship_protection`.
2. Optional: set up the web check.
   - Create a Google Cloud project and turn on the **Cloud Vision API**.
   - Create an API key and set `GOOGLE_VISION_API_KEY` in `.env`.
   - Google gives the first 1,000 images a month free. Without a key, the web check is skipped.
3. Set `FRONTEND_URL` and `EARNINGS_HOLD_DAYS` in `.env` (see `.env.example`).
4. Make at least one user an admin (`type = ADMIN`) to use the review and claims pages.

## API

| Method | Route | Who |
|---|---|---|
| POST | `/api/v1/art/:id/proof` | Artist (own artwork in review) |
| GET | `/api/v1/wallet/earnings` | Logged-in user |
| POST | `/api/v1/disputes` | Logged-in user (multipart: `claimedArtId`, `claimantArtId?`, `message`, `links`, `files[]`) |
| GET | `/api/v1/disputes/mine` | Logged-in user |
| POST | `/api/v1/disputes/:id/respond` | The accused uploader |
| GET | `/api/v1/admin/reviews` | Admin |
| POST | `/api/v1/admin/reviews/:id` | Admin: `{ decision: APPROVE \| REJECT, strike?, note? }` |
| GET | `/api/v1/admin/disputes?status=OPEN` | Admin |
| POST | `/api/v1/admin/disputes/:id/resolve` | Admin: `{ decision: UPHOLD \| DISMISS, note?, strikeClaimant? }` |
