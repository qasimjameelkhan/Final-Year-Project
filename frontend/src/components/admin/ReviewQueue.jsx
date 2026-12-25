import React, { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import SideBar from "./SideBar";
import Loader from "../Loader";
import { EvidenceList, SideBySide, adminStyles } from "./AdminShared";

const REASONS = {
  EDITED_COPY: "Looks like an edited copy of an existing artwork",
  FOUND_ONLINE: "Found on other websites",
};

const ReviewCase = ({ art, onDone }) => {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const decide = async (decision, strike = false) => {
    setBusy(true);
    try {
      await axios.post(
        `/api/v1/admin/reviews/${art.id}`,
        { decision, strike, note },
        { withCredentials: true }
      );
      toast.success(decision === "APPROVE" ? "Approved and registered" : "Rejected");
      onDone();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed");
      setBusy(false);
    }
  };

  const proof = art.proofFiles || {};
  const similarity =
    art.matchDistance != null ? Math.round(((64 - art.matchDistance) / 64) * 100) : null;

  return (
    <div className="case">
      <div className="case-head">
        <div>
          <strong>{art.title}</strong>{" "}
          <span className="muted">
            by {art.user.username} · {art.user.strikes} strike(s)
          </span>
        </div>
        <span className="pill">{REASONS[art.reviewReason] || art.reviewReason}</span>
      </div>

      {art.reviewReason === "EDITED_COPY" ? (
        <>
          <SideBySide
            left={art.matchedArt}
            right={{ ...art, user: art.user }}
            leftLabel="Existing artwork (earlier)"
            rightLabel={`New upload${similarity != null ? ` (${similarity}% similar)` : ""}`}
          />
        </>
      ) : (
        <>
          <SideBySide left={{ ...art, user: art.user }} right={null} leftLabel="New upload" rightLabel=" " />
          <div className="block-title">Found online</div>
          <ul className="evidence">
            {(art.webMatches?.pages || []).map((p) => (
              <li key={p.url}>
                🌐{" "}
                <a href={p.url} target="_blank" rel="noreferrer">
                  {p.title || p.url}
                </a>
                {p.exact ? " (exact match)" : ""}
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="block-title">Proof of creation from the artist</div>
      <EvidenceList files={proof.files} links={proof.links} notes={proof.notes} />

      <div className="actions">
        <input
          type="text"
          placeholder="Note to the artist (optional)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <button className="btn btn-green" disabled={busy} onClick={() => decide("APPROVE")}>
          Approve
        </button>
        <button className="btn btn-grey" disabled={busy} onClick={() => decide("REJECT")}>
          Reject
        </button>
        <button className="btn btn-red" disabled={busy} onClick={() => decide("REJECT", true)}>
          Reject + strike
        </button>
      </div>
    </div>
  );
};

const ReviewQueue = () => {
  const [reviews, setReviews] = useState(null);

  const load = useCallback(() => {
    axios
      .get("/api/v1/admin/reviews", { withCredentials: true })
      .then(({ data }) => setReviews(data.reviews))
      .catch((err) => {
        toast.error(err.response?.data?.message || "Could not load reviews");
        setReviews([]);
      });
  }, []);
  useEffect(load, [load]);

  return (
    <div className="admin-dashboard">
      <SideBar />
      <div className="main-content">
        <div className="admin-page">
          <h1>Artwork Reviews</h1>
          <p className="intro">
            Uploads that look like an edited copy, or that were found elsewhere online. Approving
            registers the artwork on the blockchain in the artist's name.
          </p>
          {reviews === null ? (
            <Loader />
          ) : reviews.length === 0 ? (
            <p className="muted">Nothing to review. 🎉</p>
          ) : (
            reviews.map((art) => <ReviewCase key={art.id} art={art} onDone={load} />)
          )}
        </div>
      </div>
      <style jsx>{adminStyles}</style>
    </div>
  );
};

export default ReviewQueue;
