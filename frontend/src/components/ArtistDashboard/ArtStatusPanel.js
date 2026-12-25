import React, { useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";

const MESSAGES = {
  DRAFT: "Being checked for copies. This usually takes under a minute.",
  UNDER_REVIEW: {
    EDITED_COPY:
      "This looks similar to an artwork already on ArtistryHub, so a moderator will compare them. Upload proof that you created it to speed this up.",
    FOUND_ONLINE:
      "We found this image on other websites. If it's yours, upload proof that you created it (work-in-progress photos, a layered file, the original high-resolution file, or a link to your earlier post).",
  },
  REJECTED: {
    SAME_AS_EXISTING:
      "Rejected because another artist already registered this artwork. If it is really yours, you can file an authorship claim with proof.",
    DUPLICATE_OWN:
      "Not listed: you've already uploaded this image. Edit your existing listing instead.",
  },
  DISPUTED: "Paused: another artist has filed an authorship claim. Respond from the Claims tab.",
  REMOVED: "Removed after an authorship claim was upheld.",
};

// Explains an artwork's review status to its artist, with the right next step.
const ArtStatusPanel = ({ art, onChanged }) => {
  const [open, setOpen] = useState(false);
  const [files, setFiles] = useState([]);
  const [links, setLinks] = useState("");
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);

  const msg = MESSAGES[art.status];
  const text = typeof msg === "string" ? msg : msg?.[art.reviewReason];
  if (!text && !art.authorshipCorrected) return null;

  const proofCount =
    (art.proofFiles?.files?.length || 0) + (art.proofFiles?.links?.length || 0);

  const sendProof = async (e) => {
    e.preventDefault();
    const form = new FormData();
    [...files].forEach((f) => form.append("files", f));
    form.append("links", JSON.stringify(links.split(/\s+/).filter(Boolean)));
    if (note) form.append("note", note);
    setSending(true);
    try {
      await axios.post(`/api/v1/art/${art.id}/proof`, form, { withCredentials: true });
      toast.success("Proof sent. A moderator will review it soon.");
      setOpen(false);
      setFiles([]);
      setLinks("");
      setNote("");
      onChanged && onChanged();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not send proof");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className={`status-panel sp-${art.status.toLowerCase()}`}>
      {art.authorshipCorrected && art.status === "LIVE" ? (
        <p>✓ Authorship confirmed after a claim. The certificate now names you as the artist.</p>
      ) : (
        <p>{text}</p>
      )}

      {art.status === "UNDER_REVIEW" && (
        <>
          {proofCount > 0 && <p className="sp-small">Proof sent: {proofCount} item(s).</p>}
          {art.reviewReason === "FOUND_ONLINE" && art.webMatches?.pages?.length > 0 && (
            <details className="sp-small">
              <summary>Where we found it</summary>
              <ul>
                {art.webMatches.pages.slice(0, 5).map((p) => (
                  <li key={p.url}>
                    <a href={p.url} target="_blank" rel="noreferrer">
                      {p.title || p.url}
                    </a>
                  </li>
                ))}
              </ul>
            </details>
          )}
          {!open ? (
            <button className="sp-btn" onClick={() => setOpen(true)}>
              Upload proof
            </button>
          ) : (
            <form onSubmit={sendProof} className="sp-form">
              <label>
                Files (up to 5: photos, PSD, Procreate, PDF)
                <input type="file" multiple onChange={(e) => setFiles(e.target.files)} />
              </label>
              <label>
                Links to your earlier posts (one per line)
                <textarea rows={2} value={links} onChange={(e) => setLinks(e.target.value)} />
              </label>
              <label>
                Note (optional)
                <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} />
              </label>
              <div>
                <button className="sp-btn" disabled={sending || (!files.length && !links.trim())}>
                  {sending ? "Sending…" : "Send proof"}
                </button>
                <button type="button" className="sp-link" onClick={() => setOpen(false)}>
                  Cancel
                </button>
              </div>
            </form>
          )}
        </>
      )}

      {art.status === "REJECTED" && art.reviewReason === "SAME_AS_EXISTING" && art.matchedArtId && (
        <Link className="sp-btn" to={`/claim/${art.matchedArtId}?mine=${art.id}`}>
          This is my work: file a claim
        </Link>
      )}

      <style jsx>{`
        .status-panel {
          margin-top: 0.75rem;
          padding: 0.75rem;
          border-radius: 10px;
          font-size: 0.85rem;
          background: var(--glass-soft); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur);
          color: var(--ink);
        }
        .sp-under_review,
        .sp-draft {
          background: var(--warn-soft);
        }
        .sp-rejected,
        .sp-removed {
          background: var(--danger-soft);
        }
        .sp-disputed {
          background: var(--warn-soft);
        }
        .sp-live {
          background: var(--success-soft);
        }
        .sp-small {
          font-size: 0.8rem;
          margin-top: 0.4rem;
        }
        .sp-btn {
          display: inline-block;
          margin-top: 0.5rem;
          background: var(--prism);
          color: #fff;
          border: none;
          padding: 0.4rem 0.8rem;
          border-radius: 10px;
          cursor: pointer;
          text-decoration: none;
          font-size: 0.85rem;
        }
        .sp-btn:disabled {
          opacity: 0.5;
        }
        .sp-link {
          background: none;
          border: none;
          color: var(--ink-soft);
          margin-left: 0.5rem;
          cursor: pointer;
        }
        .sp-form label {
          display: block;
          margin-top: 0.5rem;
        }
        .sp-form input,
        .sp-form textarea {
          display: block;
          width: 100%;
          margin-top: 0.2rem;
          padding: 0.3rem;
          border: 1px solid var(--line);
          border-radius: 10px;
          background: var(--glass); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur);
        }
      `}</style>
    </div>
  );
};

export default ArtStatusPanel;