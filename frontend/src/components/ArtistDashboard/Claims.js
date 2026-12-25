import React, { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";

export const fileUrl = (url) => `${process.env.REACT_APP_API_URL || ""}${url}`;

export const StatusTag = ({ status }) => {
  const colors = { OPEN: "#f59e0b", UPHELD: "#10b981", DISMISSED: "#6b7280" };
  const labels = { OPEN: "Under review", UPHELD: "Accepted", DISMISSED: "Not accepted" };
  return (
    <span
      style={{
        background: colors[status],
        color: "#fff",
        borderRadius: 9999,
        padding: "2px 10px",
        fontSize: 12,
        fontWeight: 600,
      }}
    >
      {labels[status] || status}
    </span>
  );
};

const RespondForm = ({ dispute, onDone }) => {
  const [text, setText] = useState("");
  const [files, setFiles] = useState([]);
  const [sending, setSending] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const form = new FormData();
    form.append("response", text);
    [...files].forEach((f) => form.append("files", f));
    setSending(true);
    try {
      await axios.post(`/api/v1/disputes/${dispute.id}/respond`, form, { withCredentials: true });
      toast.success("Response sent to the moderators");
      onDone();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not send response");
    } finally {
      setSending(false);
    }
  };

  return (
    <form onSubmit={submit} className="claim-respond">
      <textarea
        rows={3}
        placeholder="Explain how you created this artwork"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <input type="file" multiple onChange={(e) => setFiles(e.target.files)} />
      <button disabled={sending || text.trim().length < 10}>{sending ? "Sending…" : "Send response"}</button>
    </form>
  );
};

// Artist dashboard tab: claims I filed, and claims against my artworks.
const Claims = () => {
  const [data, setData] = useState({ filed: [], against: [] });
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    axios
      .get("/api/v1/disputes/mine", { withCredentials: true })
      .then(({ data }) => setData(data))
      .catch(() => toast.error("Could not load claims"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  if (loading) return <div className="loading">Loading…</div>;

  const Card = ({ d, mine }) => (
    <div className="claim-card">
      <img src={d.claimedArt?.imageUrl} alt={d.claimedArt?.title} />
      <div className="claim-body">
        <div className="claim-head">
          <strong>{d.claimedArt?.title}</strong> <StatusTag status={d.status} />
        </div>
        <p className="claim-meta">
          {mine
            ? `You claimed this artwork from ${d.claimedArt?.user?.username}`
            : `${d.claimant?.username} says this artwork is theirs`}{" "}
          · {new Date(d.createdAt).toLocaleDateString()}
        </p>
        {!mine && <p className="claim-quote">"{d.message}"</p>}
        {d.adminNote && d.status !== "OPEN" && <p className="claim-meta">Moderator: {d.adminNote}</p>}
        {!mine && d.status === "OPEN" && !d.response && <RespondForm dispute={d} onDone={load} />}
        {!mine && d.response && <p className="claim-meta">Your response was sent.</p>}
      </div>
    </div>
  );

  return (
    <div className="claims">
      <h2>Authorship Claims</h2>
      <p className="subtitle">
        If someone uploaded your artwork, open it on ArtistryHub and press "Report stolen artwork".
      </p>

      <h3>Claims against my artworks</h3>
      {data.against.length ? data.against.map((d) => <Card key={d.id} d={d} />) : <p>None. 🎉</p>}

      <h3>Claims I filed</h3>
      {data.filed.length ? data.filed.map((d) => <Card key={d.id} d={d} mine />) : <p>None.</p>}

      <p className="claim-meta">
        <Link to="/verify">Check any image against the blockchain registry</Link>
      </p>

      <style jsx>{`
        .claims h2 {
          font-size: 1.6rem;
          color: var(--ink);
          margin-bottom: 0.3rem;
        }
        .claims .subtitle {
          color: var(--ink-soft);
          font-size: 0.9rem;
        }
        .claims h3 {
          margin: 1.5rem 0 0.5rem;
          font-size: 1.1rem;
        }
        .claim-card {
          display: flex;
          gap: 1rem;
          padding: 1rem;
          border: 1px solid var(--line);
          border-radius: var(--r-control);
          margin-bottom: 0.75rem;
          background: var(--glass); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur);
        }
        .claim-card img {
          width: 110px;
          height: 110px;
          object-fit: cover;
          border-radius: 10px;
        }
        .claim-body {
          flex: 1;
        }
        .claim-head {
          display: flex;
          gap: 0.5rem;
          align-items: center;
          flex-wrap: wrap;
        }
        .claim-meta {
          color: var(--ink-soft);
          font-size: 0.85rem;
          margin-top: 0.3rem;
        }
        .claim-quote {
          font-style: italic;
          margin-top: 0.4rem;
        }
        .claim-respond {
          margin-top: 0.6rem;
          display: grid;
          gap: 0.4rem;
        }
        .claim-respond textarea {
          border: 1px solid var(--line);
          border-radius: 10px;
          padding: 0.4rem;
        }
        .claim-respond button {
          justify-self: start;
          background: var(--prism);
          color: #fff;
          border: none;
          border-radius: 10px;
          padding: 0.4rem 0.8rem;
          cursor: pointer;
        }
        .claim-respond button:disabled {
          opacity: 0.5;
        }
      `}</style>
    </div>
  );
};

export default Claims;
