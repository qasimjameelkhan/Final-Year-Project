import React, { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { useDispatch } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { getUserProfile } from "../../actions/userAction";
import ArtistBadge from "../ArtistBadge";

const STATUS_TEXT = {
  PENDING: ["⏳", "We're checking your portfolio. This usually takes a minute."],
  AUTO_APPROVED: ["✅", "Your portfolio passed our automatic checks. You're approved!"],
  APPROVED: ["✅", "A moderator approved your artist account."],
  NEEDS_REVIEW: [
    "🔎",
    "Some portfolio images also appear elsewhere, so a moderator will review your account. Connecting your Instagram is the fastest way to prove they're yours.",
  ],
  REJECTED: ["⛔", "Your artist application was not approved."],
};

// Artist verification: status, trust score, and ways to prove ownership.
const ArtistVerification = () => {
  const [data, setData] = useState(null);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const dispatch = useDispatch();
  const location = useLocation();
  const navigate = useNavigate();

  const load = useCallback(async () => {
    try {
      const { data } = await axios.get("/api/v1/artist/verification", { withCredentials: true });
      setData(data.verification);
      if (data.verification.isVerifiedArtist) dispatch(getUserProfile()); // unlocks the dashboard
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not load verification status");
    }
  }, [dispatch]);

  useEffect(() => {
    load();
  }, [load]);

  // Poll while the automatic check is still running
  useEffect(() => {
    if (data?.status !== "PENDING") return;
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [data?.status, load]);

  // Result of the Instagram connection (Instagram redirects back here)
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const ig = q.get("instagram");
    if (!ig) return;
    if (ig === "linked") toast.success(`Instagram @${q.get("ig")} connected`);
    else if (ig === "error") toast.error(q.get("message") || "Instagram connection failed");
    navigate(location.pathname, { replace: true });
    load();
  }, [location, navigate, load]);

  const connectInstagram = async () => {
    try {
      const { data } = await axios.get("/api/v1/artist/instagram/connect", { withCredentials: true });
      window.location.href = data.url;
    } catch (err) {
      toast.error(err.response?.data?.message || "Instagram is not available");
    }
  };

  const requestCode = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await axios.post("/api/v1/artist/verification/social", { url }, { withCredentials: true });
      toast.success("Code created. Add it to your profile bio.");
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not create a code");
    } finally {
      setBusy(false);
    }
  };

  const recheck = async () => {
    setBusy(true);
    try {
      await axios.post("/api/v1/artist/verification/recheck", {}, { withCredentials: true });
      toast.success("Checked again");
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not re-check");
    } finally {
      setBusy(false);
    }
  };

  if (!data) return <div className="loading">Loading…</div>;
  const [icon, text] = STATUS_TEXT[data.status] || STATUS_TEXT.PENDING;
  const { trust, report } = data;

  return (
    <div className="av">
      <h2>Artist Verification</h2>

      <div className={`av-status av-${data.status.toLowerCase()}`}>
        <span className="av-icon">{icon}</span>
        <p>{text}</p>
      </div>

      <div className="av-grid">
        <div className="av-card">
          <h3>Trust score</h3>
          <div className="av-score">
            <span>{trust.score}</span>/100 <ArtistBadge level={trust.level} />
          </div>
          <div className="av-bar">
            <div style={{ width: `${trust.score}%` }} />
          </div>
          <ul className="av-parts">
            {trust.parts.map((p) => (
              <li key={p.label}>
                <span>{p.label}</span>
                <span className={p.points < 0 ? "neg" : "pos"}>
                  {p.points > 0 ? "+" : ""}
                  {p.points}
                </span>
              </li>
            ))}
          </ul>
          <p className="av-small">
            {data.weeklyUploadLimit
              ? `You can upload ${data.weeklyUploadLimit} artwork(s) a week. Reach 60 points for unlimited uploads and the Verified badge.`
              : "Unlimited uploads."}
          </p>
        </div>

        {data.status === "REJECTED" ? (
          <div className="av-card">
            <h3>Think this is a mistake?</h3>
            <p className="av-small">
              Reply to the email we sent you with links to your earlier posts or work-in-progress
              photos, and a moderator will take another look.
            </p>
          </div>
        ) : (
        <div className="av-card">
          <h3>Prove your accounts</h3>
          <div className="av-step">
            <strong>Instagram</strong>
            {data.instagram.username ? (
              <p>
                ✓ Connected as <b>@{data.instagram.username}</b>
                {data.instagram.matches > 0 && ` · ${data.instagram.matches} portfolio image(s) found on your posts`}
              </p>
            ) : data.instagram.available ? (
              <>
                <p className="av-small">
                  Instant and worth the most points. Requires a free Instagram Creator or Business account.
                </p>
                <button className="av-btn" onClick={connectInstagram}>
                  Connect Instagram
                </button>
              </>
            ) : (
              <p className="av-small">Instagram connection isn't set up on this server yet.</p>
            )}
          </div>

          <div className="av-step">
            <strong>Any other profile (Behance, ArtStation, DeviantArt…)</strong>
            {data.social.verifiedAt ? (
              <p>✓ Confirmed: {data.social.url}</p>
            ) : data.social.code ? (
              <p className="av-small">
                Add <code className="av-code">{data.social.code}</code> to the bio of{" "}
                <a href={data.social.url} target="_blank" rel="noreferrer">
                  {data.social.url}
                </a>
                . A moderator will confirm it, then you can remove it.
              </p>
            ) : (
              <form onSubmit={requestCode} className="av-form">
                <input
                  placeholder="https://www.behance.net/yourname"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                />
                <button className="av-btn" disabled={busy || !url}>
                  Get code
                </button>
              </form>
            )}
          </div>
        </div>
        )}
      </div>

      {report && (
        <div className="av-card">
          <h3>Portfolio check</h3>
          <p className="av-small">
            {report.imageCount} image(s) checked{report.webChecked ? " against ArtistryHub and the web" : " against ArtistryHub"}
            {report.checkedAt && ` · ${new Date(report.checkedAt).toLocaleString()}`}
          </p>
          {report.flags.map((f) => (
            <p key={f.type} className="av-flag">
              ⚠ {f.message}
            </p>
          ))}
          <div className="av-thumbs">
            {report.images.map((img) => (
              <figure key={img.url}>
                <img src={img.url} alt="Portfolio" />
                <figcaption>
                  {img.matches.length
                    ? "Matches another artist"
                    : img.foundOnline
                    ? "Found online"
                    : img.onOwnInstagram
                    ? "On your Instagram ✓"
                    : "Clean ✓"}
                </figcaption>
              </figure>
            ))}
          </div>
          {data.status === "NEEDS_REVIEW" && (
            <button className="av-btn av-ghost" disabled={busy} onClick={recheck}>
              Check again
            </button>
          )}
        </div>
      )}

      <style jsx>{`
        .av h2 {
          font-size: 1.6rem;
          margin-bottom: 1rem;
          color: var(--ink);
        }
        .av-status {
          display: flex;
          gap: 0.75rem;
          align-items: center;
          padding: 1rem;
          border-radius: var(--r-control);
          background: var(--glass-soft); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur);
          margin-bottom: 1rem;
        }
        .av-auto_approved,
        .av-approved {
          background: var(--success-soft);
        }
        .av-needs_review,
        .av-pending {
          background: var(--warn-soft);
        }
        .av-rejected {
          background: var(--danger-soft);
        }
        .av-icon {
          font-size: 1.5rem;
        }
        .av-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1rem;
          margin-bottom: 1rem;
        }
        .av-card {
          background: var(--glass); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur);
          border: 1px solid var(--line);
          border-radius: var(--r-control);
          padding: 1rem;
        }
        .av-card h3 {
          font-weight: 600;
          margin-bottom: 0.5rem;
        }
        .av-score span {
          font-size: 2rem;
          font-weight: 700;
        }
        .av-bar {
          height: 8px;
          background: var(--glass-soft); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur);
          border-radius: 10px;
          margin: 0.5rem 0;
          overflow: hidden;
        }
        .av-bar div {
          height: 100%;
          background: linear-gradient(90deg, var(--warn), var(--success));
        }
        .av-parts {
          list-style: none;
          padding: 0;
          font-size: 0.85rem;
        }
        .av-parts li {
          display: flex;
          justify-content: space-between;
          padding: 0.2rem 0;
          border-bottom: 1px dashed #f3f4f6;
        }
        .pos {
          color: var(--success);
        }
        .neg {
          color: var(--danger);
        }
        .av-small {
          font-size: 0.8rem;
          color: var(--ink-soft);
          margin-top: 0.4rem;
        }
        .av-step {
          margin-bottom: 1rem;
        }
        .av-btn {
          margin-top: 0.4rem;
          background: var(--prism);
          color: #fff;
          border: none;
          border-radius: 10px;
          padding: 0.45rem 0.9rem;
          cursor: pointer;
        }
        .av-btn:disabled {
          opacity: 0.5;
        }
        .av-ghost {
          background: var(--ink-soft);
        }
        .av-form {
          display: flex;
          gap: 0.5rem;
        }
        .av-form input {
          flex: 1;
          border: 1px solid var(--line);
          border-radius: 10px;
          padding: 0.4rem;
          margin-top: 0.4rem;
        }
        .av-code {
          background: var(--accent-soft);
          padding: 1px 6px;
          border-radius: 10px;
          font-weight: 700;
        }
        .av-flag {
          color: var(--warn-ink);
          font-size: 0.85rem;
          margin-top: 0.3rem;
        }
        .av-thumbs {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
          gap: 0.6rem;
          margin-top: 0.75rem;
        }
        .av-thumbs img {
          width: 100%;
          height: 90px;
          object-fit: cover;
          border-radius: 10px;
        }
        .av-thumbs figcaption {
          font-size: 0.72rem;
          color: var(--ink-soft);
          text-align: center;
        }
        @media (max-width: 768px) {
          .av-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
};

export default ArtistVerification;
