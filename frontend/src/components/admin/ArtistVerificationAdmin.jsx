import React, { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import SideBar from "./SideBar";
import Loader from "../Loader";
import { adminStyles } from "./AdminShared";
import ArtistBadge from "../ArtistBadge";

const ArtistCase = ({ a, onDone }) => {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const decide = async (decision) => {
    setBusy(true);
    try {
      const { data } = await axios.post(
        `/api/v1/admin/artist-verifications/${a.userid}`,
        { decision, note },
        { withCredentials: true }
      );
      toast.success(data.message || "Saved");
      setBusy(false);
      onDone();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed");
      setBusy(false);
    }
  };

  const r = a.report;
  return (
    <div className="case">
      <div className="case-head">
        <div>
          <strong>{a.username}</strong> <span className="muted">{a.email} · joined {new Date(a.createdAt).toLocaleDateString()}</span>{" "}
          <ArtistBadge level={a.trustLevel} score={a.trustScore} />
        </div>
        <span className="pill">{a.status.replace("_", " ")}</span>
      </div>

      <p className="muted">
        Trust {a.trustScore}/100 · {a.strikes} strike(s) ·{" "}
        {a.instagramUsername ? (
          <>
            Instagram{" "}
            <a href={`https://instagram.com/${a.instagramUsername}`} target="_blank" rel="noreferrer">
              @{a.instagramUsername}
            </a>{" "}
            ({a.instagramMatches} portfolio match(es))
          </>
        ) : (
          "no Instagram"
        )}
        {a.portfolioUrl && (
          <>
            {" "}
            ·{" "}
            <a href={a.portfolioUrl} target="_blank" rel="noreferrer">
              open portfolio PDF
            </a>
          </>
        )}
      </p>

      {a.social.code && (
        <p className="muted">
          Bio code <b>{a.social.code}</b> for{" "}
          <a href={a.social.url} target="_blank" rel="noreferrer">
            {a.social.url}
          </a>{" "}
          {a.social.verifiedAt ? "✓ confirmed" : "(open the link and check the bio)"}
        </p>
      )}

      {r && (
        <>
          {r.flags.map((f) => (
            <p key={f.type} style={{ color: "var(--warn-ink)", fontSize: "0.9rem" }}>
              ⚠ {f.message}
            </p>
          ))}
          <div className="thumbs">
            {r.images.map((img) => (
              <figure key={img.url}>
                <a href={img.url} target="_blank" rel="noreferrer">
                  <img src={img.url} alt="portfolio" />
                </a>
                <figcaption>
                  {img.matches.map((m) => (
                    <div key={`${m.kind}${m.id || m.userId}`}>
                      Matches {m.kind === "artwork" ? `"${m.title}"` : m.title} ({Math.round(((64 - m.distance) / 64) * 100)}%)
                    </div>
                  ))}
                  {img.foundOnline &&
                    img.pages.slice(0, 2).map((p) => (
                      <div key={p.url}>
                        🌐{" "}
                        <a href={p.url} target="_blank" rel="noreferrer">
                          {p.title || p.url}
                        </a>
                      </div>
                    ))}
                  {img.onOwnInstagram && <div>✓ on their Instagram</div>}
                  {!img.matches.length && !img.foundOnline && !img.onOwnInstagram && <div>Clean</div>}
                </figcaption>
              </figure>
            ))}
          </div>
        </>
      )}

      <div className="actions">
        <input type="text" placeholder="Note to the artist (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
        <button className="btn btn-green" disabled={busy} onClick={() => decide("APPROVE")}>
          Approve
        </button>
        <button className="btn btn-red" disabled={busy} onClick={() => decide("REJECT")}>
          Reject
        </button>
        {a.social.code && !a.social.verifiedAt && (
          <button className="btn btn-grey" disabled={busy} onClick={() => decide("CONFIRM_SOCIAL")}>
            Confirm bio code
          </button>
        )}
        <button className="btn btn-grey" disabled={busy} onClick={() => decide("RECHECK")}>
          Re-run checks
        </button>
      </div>
    </div>
  );
};

const ArtistVerificationAdmin = () => {
  const [status, setStatus] = useState("NEEDS_REVIEW");
  const [artists, setArtists] = useState(null);

  const load = useCallback(() => {
    setArtists(null);
    axios
      .get(`/api/v1/admin/artist-verifications?status=${status}`, { withCredentials: true })
      .then(({ data }) => setArtists(data.artists))
      .catch((err) => {
        toast.error(err.response?.data?.message || "Could not load artists");
        setArtists([]);
      });
  }, [status]);
  useEffect(load, [load]);

  const tabs = [
    ["NEEDS_REVIEW", "Needs review"],
    ["SOCIAL", "Bio codes to confirm"],
    ["AUTO_APPROVED", "Auto-approved"],
    ["ALL", "All artists"],
  ];

  return (
    <div className="admin-dashboard">
      <SideBar />
      <div className="main-content">
        <div className="admin-page">
          <h1>Artist Verification</h1>
          <p className="intro">
            Portfolios are checked automatically. Clean ones are approved straight away; only
            suspicious ones land here.
          </p>
          <div className="tabs">
            {tabs.map(([k, label]) => (
              <button key={k} className={status === k ? "on" : ""} onClick={() => setStatus(k)}>
                {label}
              </button>
            ))}
            <button className="refresh" onClick={load} title="Reload the list">
              Refresh
            </button>
          </div>
          {artists === null ? (
            <Loader />
          ) : artists.length === 0 ? (
            <p className="muted">No artists in this list.</p>
          ) : (
            artists.map((a) => <ArtistCase key={a.userid} a={a} onDone={load} />)
          )}
        </div>
      </div>
      <style jsx>{`
        ${adminStyles}
        .refresh {
          margin-left: auto;
        }
        .thumbs {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
          gap: 0.75rem;
          margin-top: 0.75rem;
        }
        .thumbs img {
          width: 100%;
          height: 120px;
          object-fit: cover;
          border-radius: 10px;
        }
        .thumbs figcaption {
          font-size: 0.75rem;
          color: var(--ink-soft);
          margin-top: 0.25rem;
          word-break: break-word;
        }
        .thumbs a {
          color: var(--accent-deep);
        }
      `}</style>
    </div>
  );
};

export default ArtistVerificationAdmin;