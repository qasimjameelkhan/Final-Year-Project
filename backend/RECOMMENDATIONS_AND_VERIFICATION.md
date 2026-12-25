# AI Recommendations and Automatic Artist Verification

## Recommendations (`utils/recommender.js`)

ArtistryHub uses a **hybrid recommender** that combines three signals.

| Signal | What it uses |
|---|---|
| **Content-based filtering** | Each artwork's look: a 12-bin colour histogram weighted by saturation, brightness and saturation bands, and visual complexity (edge strength). Also its subject: TF-IDF over the title, description and category. Plus category match and price similarity. |
| **Collaborative filtering** | Item-to-item co-occurrence in buyers' histories: views count 1, cart adds 3, purchases 5. In other words, "buyers who liked this also liked…". |
| **Popularity and freshness** | Interactions in the last 30 days and the upload date. Used for new visitors (cold start). |

How each recommendation is built:

- **For you:** builds a taste profile from the user's interactions. Recent activity counts more (14-day half-life). Every live artwork is scored as 55% content + 35% collaborative + 10% popularity. Artworks the user bought or made are excluded, and at most 2 per artist are shown so the list stays varied.
- **You may also like:** scored as 65% content + 30% collaborative + 5% popularity.
- **Interaction tracking:** artwork page views (once per hour per user), cart adds and purchases.
- **Features:** computed once per artwork and stored in `Arts.features`.

| API | |
|---|---|
| `GET /api/v1/recommendations/for-you?limit=8` | Personalised when logged in, otherwise "trending" |
| `GET /api/v1/arts/:id/similar?limit=6` | Similar artworks (also used for "related arts" on the artwork page) |

## Artist verification (`utils/artistVerification.js`)

Each new artist's portfolio PDF is checked automatically right after sign-up:

1. **Images extracted:** the artwork images are pulled out of the PDF (`python/ExtractPortfolioImages.py`).
2. **Compared with ArtistryHub:** each image is checked against every artwork and every other artist's portfolio (image fingerprints, mirror-aware).
3. **Searched on the web:** up to 4 images are searched with Google Vision, if configured.
4. **Text compared:** the PDF text is compared with other portfolios (the original `CheckPDF.py`, fixed so image-only PDFs no longer count as duplicates of each other).
5. **Own posts allowed:** images that are also on the artist's **own** Instagram don't count as "found online".

What happens next:

- **Clean:** the artist is approved automatically.
- **Copied, found online or duplicate text:** the artist goes to **Admin → Artist Verification**.

**Proving accounts**
- **Instagram (instant):** "Connect Instagram" uses Instagram's official login (Instagram API with Instagram Login, `instagram_business_basic`). It works for free Creator and Business accounts. The artist's recent posts are fingerprinted and matched against their portfolio. The access token is used once and never stored, and one Instagram account can only belong to one artist.
- **Any other site:** the artist gets a code such as `AH-3F9C2A` to put in their profile bio, and an admin confirms it.

**Trust score (0–100)**

| | Points |
|---|---|
| Portfolio clean or approved | +35 |
| Instagram connected | +25 |
| Portfolio found on own Instagram | +10 |
| Bio code confirmed | +20 (+5 if Instagram is also connected) |
| Time on ArtistryHub | up to +10 |
| Completed sales | +3 each, up to +15 |
| Registered original artworks | +1 each, up to +10 |
| Each strike | −20 |
| Each upheld claim against them | −40 |

- **Levels:** VERIFIED (60+, unlimited uploads), NEW (30–59, 5 uploads a week), RESTRICTED (under 30, 1 a week).
- **When it updates:** after sales, strikes, claim decisions and approvals, and every night.

## Other automation (`utils/automation.js`, `cron/duplicateChecks.js`)

| Job | When |
|---|---|
| Review waiting artworks | On upload, and hourly |
| Verify new or unchecked artists | On sign-up, and hourly |
| Pay out held earnings | Hourly |
| Retry failed blockchain registrations (up to 5 times) | Hourly |
| Claim deadlines (reminder 2 days before, admin alert at the deadline) | Hourly |
| Recalculate all trust scores | Nightly at 03:17 |

## Instagram setup

1. Create an app at developers.facebook.com.
2. Add **Instagram → API setup with Instagram login**.
3. Add the redirect URI from `INSTAGRAM_REDIRECT_URI` to the app.
4. Copy the app ID and secret into `.env`.

While the app is in development mode, only Instagram accounts added as testers can connect.
