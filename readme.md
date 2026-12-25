# ArtistryHub: A Marketplace for Buyers and Artists

Final Year Project, BS Software Engineering, COMSATS University Islamabad (Abbottabad Campus).

ArtistryHub is a web marketplace where artists sell original artwork and buyers can trust
what they buy. Every upload is checked for copies, ownership is recorded on a blockchain,
and stolen art can be claimed back.

## Features

**For artists**
- **Automatic verification:** sign up with a portfolio PDF. The artwork images are extracted and checked against ArtistryHub and the web. Clean portfolios are approved in about a minute.
- **Trust score (0–100) and badges:** ✓ Verified Artist, ● New Artist, or Limited. Connecting Instagram proves your accounts and raises the score. New artists have a weekly upload limit until they build trust.
- **Upload checks and proof:** artworks are reviewed on upload, and the artist can add proof of creation when an upload needs review.
- **Authorship claims:** file a claim if your work was stolen, or respond if someone claims yours.
- **Earnings:** wallet, Stripe top-ups, and seller earnings released 14 days after a sale.

**For buyers**
- **AI recommendations:** "Recommended for you" is built from your views, cart and purchases. "You may also like" appears on every artwork, and visitors see "Trending now".
- **Proof of Authorship certificate:** shown on every artwork and backed by a blockchain record.
- **Automatic refunds** if an artwork you bought is proven stolen.

**For admins**
- Approve, reject or re-check artists.
- Review suspicious uploads side by side with the original.
- Decide authorship claims.
- Give strikes: a warning, then a 30-day upload ban, then a blocked account.

**Automated in the background**
- Copy detection: perceptual image hashing (average and difference hashes, mirror-aware) plus Google Cloud Vision web search.
- Blockchain: a Solidity smart contract on Polygon records authorship, sales, disputes and corrections. Failed registrations are retried automatically.
- Claim deadlines: a reminder on day 5, and admins are alerted on day 7.
- Hourly jobs for reviews, verification and payouts, plus nightly trust-score updates.

## Tech stack

React, Redux, Node.js, Express, Prisma, MySQL, Python (PyPDF2, Pillow, ImageHash, OpenCV),
sharp, Solidity, ethers.js, Polygon, Stripe, Google Cloud Vision, and the Instagram API.

## Running it

```
# backend
cd backend
npm install
cp .env.example .env        # then fill in DATABASE_URL, JWT_SECRET, API_URL, PORT, Stripe keys
npx prisma migrate dev
npx prisma generate
python -m venv python/venv  # then activate it and run: pip install -r python/requirements.txt
npm run dev

# frontend
cd frontend
npm install
npm start
```

Optional services. Each feature switches itself off when its keys are missing:

- **Blockchain:** see [backend/blockchain/README.md](backend/blockchain/README.md) (Polygon Amoy testnet, free).
- **Web check:** set `GOOGLE_VISION_API_KEY` (the first 1,000 images a month are free).
- **Instagram connection:** set `INSTAGRAM_APP_ID`, `INSTAGRAM_APP_SECRET` and `INSTAGRAM_REDIRECT_URI` from a Meta developer app.

More detail: [backend/AUTHORSHIP_PROTECTION.md](backend/AUTHORSHIP_PROTECTION.md) and
[backend/RECOMMENDATIONS_AND_VERIFICATION.md](backend/RECOMMENDATIONS_AND_VERIFICATION.md).

## Developer notes

## Run Migrations

```
npx prisma migrate dev --name init
```

## Generate Prisma Client

```
npx prisma generate
```

<!-- new venv -->

python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
