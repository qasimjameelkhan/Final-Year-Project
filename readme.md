# ArtistryHub: A Marketplace for Buyers and Artists

**An online art marketplace where every artwork comes with proof of who made it.**

Uploads are checked for copies before they go on sale, each approved artwork is registered to its artist on the blockchain, and artists whose work is stolen can claim it back. Buyers get recommendations based on their taste and are refunded if a piece they bought turns out to be stolen.

Final Year Project, BS Software Engineering, COMSATS University Islamabad (Abbottabad Campus), 2025.

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=node.js&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-Prisma-4479A1?logo=mysql&logoColor=white)
![Solidity](https://img.shields.io/badge/Solidity-0.8.24-363636?logo=solidity&logoColor=white)
![Python](https://img.shields.io/badge/Python-OpenCV-3776AB?logo=python&logoColor=white)
![Stripe](https://img.shields.io/badge/Payments-Stripe-635BFF?logo=stripe&logoColor=white)

![ArtistryHub demo](docs/demo/ArtistryHub-demo.gif)

▶ **[Watch the full 90-second walkthrough (MP4)](docs/demo/ArtistryHub-demo.mp4)**

> The artworks in the screenshots and video are original pictures generated for this demo, and the people are demo accounts.

---

## Contents

- [The problem](#the-problem)
- [What it does](#what-it-does)
- [Screenshots](#screenshots)
- [How copy detection works](#how-copy-detection-works)
- [Blockchain proof of authorship](#blockchain-proof-of-authorship)
- [Authorship claims](#authorship-claims)
- [Artist verification and trust score](#artist-verification-and-trust-score)
- [Recommendations](#recommendations)
- [Buyer protection and payments](#buyer-protection-and-payments)
- [Automation](#automation)
- [Architecture](#architecture)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [Testing](#testing)
- [API overview](#api-overview)
- [Limitations and future work](#limitations-and-future-work)

---

## The problem

Artists who sell online face three problems:

1. **Theft.** Anyone can download an artwork and re-upload it as their own, often cropped, flipped or recoloured so it doesn't look like a copy.
2. **No proof.** When two people claim the same piece, there is no trusted record of who had it first.
3. **Buyer risk.** A buyer can't tell whether the seller really made what they're selling.

ArtistryHub tackles all three. It detects copies at upload, keeps a public record of authorship on the blockchain, and has a claims process for disputes. Payments are held so buyers can be refunded.

---

## What it does

### For visitors

- Browse artworks, artists and new arrivals, with search and filters by category and price.
- Open any artwork to see its **Proof of Authorship** certificate: the fingerprint, when it was registered and the blockchain transaction.
- **Verify an image.** Upload any picture to check whether it is registered and who registered it first. This also recognises resized, edited and cropped copies.

### For buyers

- **Recommended for you:** picks based on what you viewed, added to your cart and bought, plus what similar buyers liked.
- Cart, wallet (with Stripe top-ups), purchase history and a buyer dashboard.
- **Buyer protection:** the artist is paid 14 days after a sale. If the piece is proven stolen in that time, the buyer is refunded.
- Only buyer accounts can add to cart or buy. Artists sell, and admins manage.

### For artists

- Sign up with a portfolio PDF. It is checked automatically, and clean portfolios are approved in about a minute.
- Upload artworks and see the result of each check in **Your studio** (live, in review, rejected and why).
- Add proof of creation (work-in-progress photos, layered files, links) when an upload is held for review.
- **Report stolen artwork** and track claims you filed or that were filed against you.
- A **trust score** with a clear breakdown. Connecting Instagram raises it and removes the weekly upload limit.

### For admins

- A dashboard with sales, commission, number of artworks and a 30-day transactions chart.
- **Artwork reviews:** suspected copies shown side by side with the original, together with the artist's proof. Approve, reject, or reject with a strike.
- **Artist verification:** portfolios that matched someone else's work, with the matching images.
- **Authorship claims:** compare both uploads, read the claim and the response, then uphold or dismiss.
- Artist and buyer lists, with portfolio PDFs and approve or block actions.

---

## Screenshots

### Home

The hero shows real artworks from the marketplace in tilted glass cases, which lean toward the mouse.

![Home](docs/screenshots/home.jpg)

| Recommended for you | Artworks |
|---|---|
| ![Recommended for you](docs/screenshots/recommended-for-you.jpg) | ![Artworks](docs/screenshots/artworks.jpg) |

| Artists | What's new |
|---|---|
| ![Artists](docs/screenshots/artists.jpg) | ![What's new](docs/screenshots/whats-new.jpg) |

### Artwork page and Proof of Authorship

![Artwork page](docs/screenshots/artwork-page.jpg)

### Verify an image

| Registered original | Cropped copy recognised |
|---|---|
| ![Verify registered](docs/screenshots/verify-registered.jpg) | ![Verify cropped copy](docs/screenshots/verify-cropped-copy.jpg) |

### Log in and sign up

| Log in | Sign up as an artist (portfolio PDF) |
|---|---|
| ![Log in](docs/screenshots/log-in.jpg) | ![Sign up](docs/screenshots/sign-up-artist.jpg) |

### Buyers

| Cart | Wallet |
|---|---|
| ![Cart](docs/screenshots/cart.jpg) | ![Wallet](docs/screenshots/wallet.jpg) |

![Buyer dashboard](docs/screenshots/buyer-dashboard.jpg)

### Artists: Your studio

| Upload artworks | My artworks, with each check result |
|---|---|
| ![Upload](docs/screenshots/studio-upload.jpg) | ![My artworks](docs/screenshots/studio-my-artworks.jpg) |

| Claims | Verification and trust score |
|---|---|
| ![Claims](docs/screenshots/studio-claims.jpg) | ![Verification](docs/screenshots/studio-verification.jpg) |

### Admin panel

![Admin dashboard](docs/screenshots/admin-dashboard.jpg)

| Artwork reviews (side by side, with proof) | Artist verification |
|---|---|
| ![Artwork reviews](docs/screenshots/admin-artwork-reviews.jpg) | ![Artist verification](docs/screenshots/admin-artist-verification.jpg) |

| Authorship claims | Artists list |
|---|---|
| ![Authorship claims](docs/screenshots/admin-authorship-claims.jpg) | ![Artists list](docs/screenshots/admin-artists.jpg) |

### Stolen artwork: claim and frozen listing

| Report stolen artwork | Listing paused during a claim |
|---|---|
| ![Claim form](docs/screenshots/claim-form.jpg) | ![Disputed artwork](docs/screenshots/disputed-artwork.jpg) |

### On phones

![Mobile](docs/screenshots/mobile.jpg)

---

## How copy detection works

Every upload goes through these checks before it can go on sale:

```
Upload
  ├─ Is it a copy of the artist's OWN work?  → blocked right away: "You've already uploaded this artwork"
  └─ Saved, then checked in the background:
       1.  Fingerprints vs every artwork        → same picture or lightly edited copy?
       1b. Keypoint matching vs recent artworks → cropped or zoomed-in copy?
       2.  Google Vision web search (optional)  → already on other websites?
       3.  Nothing found → LIVE, and registered on the blockchain
```

Three kinds of fingerprint are used, each for a different job:

| Fingerprint | How it works | Catches | Used for |
|---|---|---|---|
| **SHA-256** | Hash of the exact file bytes | Only the identical file | Blockchain record, exact Verify match |
| **Perceptual hashes** (aHash + dHash, 64 bits each) | The picture shrunk to 8×8 grey squares: which are lighter than average, and how brightness changes left to right | Resized, re-saved, mirrored and lightly edited copies | Step 1, fast, compared with every artwork |
| **ORB keypoints + RANSAC** (OpenCV) | Up to 1,500 distinctive spots (corners, edges, letters) and whether they line up in the same layout | Heavy crops and zoomed-in copies | Step 1b, the 300 most recent artworks |

**Rules:**

- **Same picture** means both hashes are within 5 bits.
- **Edited copy** means the average of the two hashes is 12 bits or fewer, and neither is more than 20 bits off. Pictures that only share a layout (for example light sky over dark ground) can match on one hash by chance, but never on both.
- **Cropped copy** means 30 or more keypoints line up. A cropped copy scored 106 in testing, while unrelated pictures score about 6–10.

| What was uploaded | By someone else | By the same artist |
|---|---|---|
| Same picture | **Rejected** + strike, and the original artist is emailed | **Blocked** (no strike) |
| Edited or cropped copy | **Admin review**, with both images side by side | **Blocked** (no strike) |
| Found on other websites | **Admin review**; the artist is asked for proof | n/a |

**Strikes:** 1 strike is a warning, 2 strikes mean a 30-day upload ban, and 3 strikes block the account. Strikes are removed if a claim later shows the artist was right.

---

## Blockchain proof of authorship

A Solidity smart contract, **`ArtRegistry`** (`backend/blockchain/contracts/ArtRegistry.sol`), stores one record per artwork:

| Function | Purpose |
|---|---|
| `registerArtwork` | Records the file's SHA-256, its perceptual hash, the artwork ID and an anonymous artist reference |
| `recordSale` | Adds each sale to the artwork's history |
| `flagDisputed` | Freezes the record while a claim is open |
| `revokeArtwork` | Marks a stolen listing as revoked |
| `reassignAuthor` | Moves authorship to the real artist when a claim is upheld (keeping the correction date) |
| `getArtwork`, `getSales` | Public reads used by the certificate and Verify pages |

- Artist and buyer references are salted hashes, so **no personal data goes on-chain**.
- The platform signs transactions with its own wallet (ethers v6). Failed registrations are retried every hour.
- It runs on **Polygon Amoy** (testnet) or a **local Ganache chain** for demos and development.

---

## Authorship claims

```mermaid
flowchart LR
  A[Someone uploads<br/>a stolen artwork] --> B[Real artist presses<br/>Report stolen artwork]
  B --> C[Listing frozen,<br/>record flagged on-chain]
  C --> D[Uploader has 7 days<br/>to respond with proof]
  D --> E{Admin decides}
  E -->|Upheld| F[Listing removed, buyers refunded,<br/>author reassigned on-chain,<br/>claimant's strike removed]
  E -->|Dismissed| G[Listing live again,<br/>false claimant gets a strike]
```

Reminders go out on day 5, and admins are alerted on day 7 if the uploader hasn't responded.

---

## Artist verification and trust score

New artists upload a **portfolio PDF** at sign-up. A Python script extracts the images and checks them against every artwork and portfolio on the site (and the web, if configured). It also runs a text check against other portfolios. Clean portfolios are approved automatically; matches go to an admin.

The **trust score** (0–100) decides how many artworks an artist can upload:

| Points | Reason |
|---|---|
| +35 | Portfolio checked and clean |
| +25 | Instagram account connected (Instagram API with Instagram Login; the token is never stored) |
| +10 | Portfolio images match their own Instagram posts |
| +5 to +20 | Bio code placed on another profile (Behance, ArtStation…) and confirmed |
| up to +10 | Time on ArtistryHub |
| up to +15 | Completed sales |
| up to +10 | Registered original artworks |
| −20 each | Strikes |
| −40 each | Upheld claims against them |

| Score | Level | Upload limit |
|---|---|---|
| 60+ | **Verified** (badge) | Unlimited |
| 30–59 | **New Artist** | 5 a week |
| under 30 | **Limited** | 1 a week |

---

## Recommendations

A hybrid recommender (`backend/utils/recommender.js`) combines:

- **Content-based similarity:** colour histogram (HSV), brightness, saturation, edge complexity, TF-IDF of title and description, category and price.
- **Item-to-item collaborative filtering:** views (weight 1), add to cart (3) and purchases (5), fading with a 14-day half-life.
- **Popularity and freshness**, with at most 2 artworks per artist in a list.

It powers **Recommended for you** on the home page (trending picks for visitors) and **You may also like** on every artwork page.

---

## Buyer protection and payments

- Buyers top up their wallet with **Stripe** and pay from it. The platform keeps a 5% commission.
- Seller earnings are **held for 14 days**, then paid automatically (once, never twice).
- If a claim against a sold artwork is upheld, the buyer is refunded from the held amount.

---

## Automation

Scheduled jobs (`backend/cron/duplicateChecks.js`, node-cron):

| When | Job |
|---|---|
| Every hour | Review waiting uploads, check waiting artist portfolios, release earnings whose hold has ended, retry failed blockchain registrations, send claim reminders and alerts |
| Every night | Recalculate every artist's trust score |

New uploads and sign-ups are also checked straight away, so the hourly run is a safety net.

---

## Architecture

```mermaid
flowchart TB
  subgraph Browser
    UI[React + Redux<br/>glass UI]
  end
  subgraph Server[Node.js / Express API]
    API[REST API /api/v1]
    REV[Copy detection<br/>artReview.js]
    VER[Artist verification<br/>artistVerification.js]
    REC[Recommender]
    CRON[Scheduled jobs]
  end
  PY[Python scripts<br/>OpenCV · Pillow · PyPDF2]
  DB[(MySQL<br/>Prisma ORM)]
  CHAIN[(ArtRegistry contract<br/>Polygon Amoy / Ganache)]
  EXT[Stripe · Google Vision ·<br/>Instagram · Email]

  UI <--> API
  API --> REV & VER & REC
  CRON --> REV & VER
  REV --> PY
  VER --> PY
  API <--> DB
  REV --> CHAIN
  API --> EXT
```

---

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Redux, React Router, Tailwind CSS, Chart.js, Stripe Elements, react-toastify |
| Design | Light "glass" theme in CSS variables (`frontend/src/index.css`); Unbounded and Manrope fonts bundled with the app |
| Backend | Node.js, Express, JWT auth (httpOnly cookie), Multer uploads, node-cron, Nodemailer |
| Database | MySQL with Prisma ORM |
| Image analysis | sharp (perceptual hashes, colour features), Python: OpenCV (ORB keypoints), Pillow, PyPDF2, Levenshtein |
| Blockchain | Solidity 0.8.24, ethers v6, solc, Ganache for local runs and tests |
| External services | Stripe, Google Cloud Vision (Web Detection), Instagram API, Gmail SMTP |

---

## Project structure

```
Final-Year-Project/
├── backend/
│   ├── blockchain/          ArtRegistry.sol, compile/deploy scripts, contract tests
│   ├── controllers/         auth, arts, orders, cart, wallet, protection, verification, blockchain
│   ├── cron/                scheduled jobs
│   ├── middleware/          auth, admin, uploads
│   ├── prisma/              schema.prisma and migrations
│   ├── python/              CheckPDF.py, ExtractPortfolioImages.py, MatchCrop.py
│   ├── routes/
│   ├── utils/               artReview, artistVerification, recommender, blockchain, earnings, disputes
│   ├── makeAdmin.js         make an account an admin, or list accounts
│   ├── registerNow.js       register existing artworks on the blockchain now
│   └── server.js
├── frontend/
│   └── src/
│       ├── components/      pages and UI (admin/, ArtistDashboard/, wallet/, Auth/ …)
│       ├── actions/ reducers/ store.js
│       └── index.css        theme variables
└── docs/                    screenshots and demo video
```

---

## Getting started

### Requirements

- **Node.js** 18 or newer
- **Python** 3.10 or newer
- **MySQL**, for example from **XAMPP**

### 1. Database

Start MySQL (in XAMPP, press **Start** next to MySQL).

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env        # Windows: copy .env.example .env
```

Fill in at least these lines in `backend/.env` (see [Configuration](#configuration)):

```env
PORT=4000
DATABASE_URL="mysql://root:@localhost:3306/artistryhub"
JWT_SECRET=any-long-random-text
API_URL=http://localhost:4000
STRIPE_SECRET_KEY=sk_test_...
```

Create the database tables, then set up Python:

```bash
npx prisma migrate dev
python -m venv python/venv
# Windows:      python\venv\Scripts\python.exe -m pip install Pillow PyPDF2 ImageHash Levenshtein opencv-python-headless
# macOS/Linux:  python/venv/bin/python -m pip install Pillow PyPDF2 ImageHash Levenshtein opencv-python-headless
npm run dev
```

The backend runs on **http://localhost:4000**.

### 3. Frontend

```bash
cd frontend
npm install
npm start
```

The app opens on **http://localhost:3000**. Add `REACT_APP_API_URL=http://localhost:4000` to `frontend/.env` if it isn't there.

### 4. Blockchain (optional, local)

```bash
cd backend
npx ganache --wallet.deterministic --database.dbPath ./chaindata   # keep this running
npm run chain:deploy                                              # in another terminal, once
```

Copy the printed `BLOCKCHAIN_CONTRACT_ADDRESS` into `.env`, set `BLOCKCHAIN_ENABLED=true`, use `BLOCKCHAIN_RPC_URL=http://127.0.0.1:8545` and Ganache's first private key, then restart the backend. To register artworks that were uploaded before the chain was switched on, run `node registerNow.js`.

### 5. Make an admin

Sign up normally, then:

```bash
cd backend
node makeAdmin.js                     # lists all accounts
node makeAdmin.js you@example.com     # makes that account an ADMIN
```

Log out and log in again to open the Admin Panel.

---

## Configuration

| Variable | Needed? | What it does |
|---|---|---|
| `DATABASE_URL` | Yes | MySQL connection string |
| `JWT_SECRET` | Yes | Signs login tokens |
| `PORT`, `API_URL` | Yes | Where the API runs |
| `STRIPE_SECRET_KEY` | Yes (any value to start) | Wallet top-ups; use a `sk_test_` key |
| `BLOCKCHAIN_ENABLED` | No | `true` to register artworks on-chain |
| `BLOCKCHAIN_RPC_URL`, `BLOCKCHAIN_PRIVATE_KEY`, `BLOCKCHAIN_CONTRACT_ADDRESS` | If blockchain is on | Network, platform wallet and deployed contract |
| `BLOCKCHAIN_REF_SALT` | If blockchain is on | Keeps on-chain user references anonymous |
| `GOOGLE_VISION_API_KEY` | No | Turns on the web search for copies |
| `INSTAGRAM_APP_ID`, `INSTAGRAM_APP_SECRET`, `INSTAGRAM_REDIRECT_URI` | No | Shows "Connect Instagram" for artists |
| `EARNINGS_HOLD_DAYS` | No | Buyer-protection hold (default 14) |
| `CLAIM_RESPONSE_DAYS` | No | Days the uploader has to answer a claim (default 7) |
| `PYTHON_PATH` | No | Python to use; defaults to `backend/python/venv` |

Features with a missing key switch themselves off, so the app always starts.

---

## Testing

- **Smart contract:** `npm run chain:test` runs 11 tests on a local Ganache chain (registration, sales, disputes, revocation, reassignment, admin-only access).
- **End-to-end:** an integration suite of **51 checks** runs the real API, database and a local blockchain, with fake Google Vision and Instagram services. It covers:
  - copy tiers (same, resized, mirrored, edited and cropped copies)
  - strikes and upload limits
  - proof uploads and admin review
  - claims upheld and dismissed, with refunds and on-chain author reassignment
  - earnings holds
  - all three recommendation modes
  - artist verification paths
  - blockchain retries and claim deadlines
  - buyer-only purchasing
  - that no endpoint leaks password hashes

---

## API overview

All routes are under `/api/v1`. Some of the main ones:

| Area | Endpoints |
|---|---|
| Auth | `POST /register`, `POST /loggedIn`, `GET /logout` |
| Artworks | `POST /art/create`, `PUT /art/update/:id`, `DELETE /art/delete/:id`, `GET /arts/getAllPublicArts`, `GET /arts/getSinglePublicArt/:id` |
| Blockchain | `GET /arts/certificate/:id`, `POST /arts/verify` |
| Protection | `POST /art/:id/proof`, `POST /disputes`, `GET /disputes/mine`, `GET /wallet/earnings` |
| Recommendations | `GET /recommendations/for-you`, `GET /arts/:id/similar` |
| Artist verification | `GET /artist/verification`, `POST /artist/verification/social`, `GET /artist/instagram/connect`, `GET /artists/:id/trust` |
| Shopping | `POST /cart/add`, `GET /cart`, `POST /order/new`, `GET /orders/me`, `GET /wallet`, `POST /wallet/add-funds` |
| Admin | `GET /admin/reviews`, `POST /admin/reviews/:id`, `GET /admin/disputes`, `POST /admin/disputes/:id/resolve`, `GET /admin/artist-verifications`, `GET /admin/transactions`, `GET /admin/analytics` |

More detail: [backend/AUTHORSHIP_PROTECTION.md](backend/AUTHORSHIP_PROTECTION.md) and [backend/RECOMMENDATIONS_AND_VERIFICATION.md](backend/RECOMMENDATIONS_AND_VERIFICATION.md).

---

## Limitations and future work

- **Chat** needs a separate Socket.IO server on port 9000, which isn't included yet.
- **Web search for copies** needs a Google Cloud Vision key (the first 1,000 images a month are free). Without it, only copies already on ArtistryHub are detected.
- **Instagram verification** needs a Meta app; it works in development mode for test users.
- The local Ganache chain is for demos. A production deployment would use Polygon mainnet and a funded platform wallet.
- Keypoint matching checks the 300 most recent artworks. A large catalogue would need an index (for example a vector database).
- A general **Report** button for buyers (fake, offensive or scam listings) is planned.

---

## Author

**Qasim Jamil Khan**, BS Software Engineering, COMSATS University Islamabad, Abbottabad Campus. GitHub: [qasimjameelkhan](https://github.com/qasimjameelkhan).
