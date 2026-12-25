import React, { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import SideBar from "./SideBar";
import Loader from "../Loader";
import { EvidenceList, SideBySide, adminStyles } from "./AdminShared";
import { StatusTag } from "../ArtistDashboard/Claims";

const DisputeCase = ({ d, onDone }) => {
  const [note, setNote] = useState("");
  const [strikeClaimant, setStrikeClaimant] = useState(false);
  const [busy, setBusy] = useState(false);

  const resolve = async (decision) => {
    const warning =
      decision === "UPHOLD"
        ? `Uphold this claim?\n\n• "${d.claimedArt.title}" will be removed\n• ${d.claimedArt.user.username}'s account will be blocked\n• the buyer (if any) will be refunded\n• authorship moves to ${d.claimant.username}, also on the blockchain\n\nThis cannot be undone.`
        : "Dismiss this claim? The listing will be restored.";
    if (!window.confirm(warning)) return;
    setBusy(true);
    try {
      const { data } = await axios.post(
        `/api/v1/admin/disputes/${d.id}/resolve`,
        { decision, note, strikeClaimant },
        { withCredentials: true }
      );
      toast.success(
        data.decision === "UPHELD"
          ? `Claim upheld${data.refund ? `, buyer refunded ${data.refund.refunded}` : ""}`
          : "Claim dismissed"
      );
      onDone();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed");
      setBusy(false);
    }
  };

  return (
    <div className="case">
      <div className="case-head">
        <div>
          <strong>{d.claimant.username}</strong> claims <strong>{d.claimedArt.title}</strong>{" "}
          <span className="muted">· filed {new Date(d.createdAt).toLocaleString()}</span>
        </div>
        <span style={{ display: "flex", gap: 6 }}>
          {d.status === "OPEN" && d.escalatedAt && <span className="pill">No response by the deadline</span>}
          <StatusTag status={d.status} />
        </span>
      </div>

      <SideBySide
        left={d.claimedArt}
        right={d.claimantArt && { ...d.claimantArt, user: d.claimant }}
        leftLabel={`Listing being claimed (was ${d.previousStatus})`}
        rightLabel="Claimant's own upload"
      />

      <div className="block-title">Claimant says</div>
      <div className="quote">{d.message}</div>
      <EvidenceList files={d.evidence || []} links={d.links || []} />

      <div className="block-title">Uploader's response</div>
      {d.response ? (
        <>
          <div className="quote">{d.response}</div>
          <EvidenceList files={d.responseEvidence || []} />
        </>
      ) : (
        <p className="muted">No response yet.</p>
      )}

      {d.status === "OPEN" ? (
        <div className="actions">
          <input
            type="text"
            placeholder="Note to both sides (optional)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <button className="btn btn-red" disabled={busy} onClick={() => resolve("UPHOLD")}>
            Uphold: it's the claimant's work
          </button>
          <button className="btn btn-grey" disabled={busy} onClick={() => resolve("DISMISS")}>
            Dismiss
          </button>
          <label className="muted">
            <input
              type="checkbox"
              checked={strikeClaimant}
              onChange={(e) => setStrikeClaimant(e.target.checked)}
            />{" "}
            Strike the claimant (false claim, dismiss only)
          </label>
        </div>
      ) : (
        d.adminNote && <p className="muted">Note: {d.adminNote}</p>
      )}
    </div>
  );
};

const DisputesAdmin = () => {
  const [status, setStatus] = useState("OPEN");
  const [disputes, setDisputes] = useState(null);

  const load = useCallback(() => {
    setDisputes(null);
    axios
      .get(`/api/v1/admin/disputes?status=${status}`, { withCredentials: true })
      .then(({ data }) => setDisputes(data.disputes))
      .catch((err) => {
        toast.error(err.response?.data?.message || "Could not load claims");
        setDisputes([]);
      });
  }, [status]);
  useEffect(load, [load]);

  return (
    <div className="admin-dashboard">
      <SideBar />
      <div className="main-content">
        <div className="admin-page">
          <h1>Authorship Claims</h1>
          <p className="intro">
            Artists who say a listing is their stolen work. The listing is frozen until you decide.
            Check the dates on the claimant's links against the upload date.
          </p>
          <div className="tabs">
            {["OPEN", "UPHELD", "DISMISSED", "ALL"].map((s) => (
              <button key={s} className={status === s ? "on" : ""} onClick={() => setStatus(s)}>
                {s[0] + s.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
          {disputes === null ? (
            <Loader />
          ) : disputes.length === 0 ? (
            <p className="muted">No claims here.</p>
          ) : (
            disputes.map((d) => <DisputeCase key={d.id} d={d} onDone={load} />)
          )}
        </div>
      </div>
      <style jsx>{adminStyles}</style>
    </div>
  );
};

export default DisputesAdmin;
