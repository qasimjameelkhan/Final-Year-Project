import React from "react";

export const fileUrl = (url) => `${process.env.REACT_APP_API_URL || ""}${url}`;

/** Evidence list: uploaded files + links */
export const EvidenceList = ({ files = [], links = [], notes = [] }) => {
  if (!files.length && !links.length && !notes.length) return <p className="muted">No proof provided.</p>;
  return (
    <ul className="evidence">
      {files.map((f) => (
        <li key={f.file}>
          📎{" "}
          <a href={fileUrl(f.url)} target="_blank" rel="noreferrer">
            {f.name}
          </a>
        </li>
      ))}
      {links.map((l) => (
        <li key={l}>
          🔗{" "}
          <a href={l} target="_blank" rel="noreferrer">
            {l}
          </a>
        </li>
      ))}
      {notes.map((n, i) => (
        <li key={i}>📝 {n}</li>
      ))}
    </ul>
  );
};

/** Two artworks side by side */
export const SideBySide = ({ left, right, leftLabel, rightLabel }) => (
  <div className="sbs">
    {[
      [left, leftLabel],
      [right, rightLabel],
    ].map(([art, label], i) => (
      <figure key={i}>
        <figcaption>{label}</figcaption>
        {art ? (
          <>
            <a href={art.imageUrl} target="_blank" rel="noreferrer">
              <img src={art.imageUrl} alt={art.title} />
            </a>
            <p>
              <strong>{art.title}</strong>
              <br />
              <span className="muted">
                by {art.user?.username || "—"} · uploaded {new Date(art.createdAt).toLocaleDateString()}
              </span>
            </p>
          </>
        ) : (
          <p className="muted">Not uploaded</p>
        )}
      </figure>
    ))}
  </div>
);

export const adminStyles = `
  .admin-dashboard { display: flex; min-height: 100vh; }
  .main-content { flex: 1; margin-left: 250px; background: transparent; min-height: 100vh; }
  .admin-page { padding: 2rem; max-width: 1100px; }
  .admin-page h1 { color: var(--ink); margin-bottom: 0.5rem; font-size: 1.5rem; }
  .admin-page .intro { color: var(--ink-soft); margin-bottom: 1.5rem; }
  .case { background: var(--glass); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur); border-radius: var(--r-control); box-shadow: var(--shadow-soft); padding: 1.25rem; margin-bottom: 1.25rem; }
  .case-head { display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap; margin-bottom: 0.75rem; }
  .pill { background: var(--warn-soft); color: var(--warn-ink); border-radius: 9999px; padding: 2px 10px; font-size: 12px; font-weight: 600; }
  .sbs { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
  .sbs figure { margin: 0; }
  .sbs figcaption { font-weight: 600; font-size: 0.85rem; color: var(--ink-soft); margin-bottom: 0.3rem; }
  .sbs img { width: 100%; height: 240px; object-fit: contain; background: var(--glass-soft); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur); border-radius: 10px; }
  .sbs p { font-size: 0.85rem; margin-top: 0.3rem; }
  .muted { color: var(--ink-soft); font-size: 0.85rem; }
  .evidence { list-style: none; padding: 0; margin: 0.3rem 0; font-size: 0.85rem; }
  .evidence li { margin: 0.2rem 0; word-break: break-all; }
  .evidence a { color: var(--accent-deep); }
  .block-title { font-weight: 600; margin-top: 1rem; font-size: 0.9rem; }
  .quote { background: var(--glass-soft); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur); border-left: 3px solid var(--line); padding: 0.5rem 0.75rem; font-size: 0.9rem; margin-top: 0.3rem; white-space: pre-wrap; }
  .actions { display: flex; gap: 0.5rem; flex-wrap: wrap; align-items: center; margin-top: 1rem; }
  .actions input[type=text] { flex: 1; min-width: 200px; border: 1px solid var(--line); border-radius: 10px; padding: 0.4rem; }
  .btn { border: none; border-radius: 10px; padding: 0.5rem 0.9rem; color: #fff; cursor: pointer; font-weight: 500; }
  .btn:disabled { opacity: 0.5; }
  .btn-green { background: var(--success); }
  .btn-red { background: var(--danger); }
  .btn-grey { background: var(--ink-soft); }
  .tabs { display: flex; gap: 0.5rem; margin-bottom: 1rem; }
  .tabs button { border: 1px solid var(--line); background: var(--glass); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur); border-radius: 10px; padding: 0.3rem 0.8rem; cursor: pointer; }
  .tabs button.on { background: var(--ink); color: #fff; }
  @media (max-width: 768px) { .main-content { margin-left: 60px; } .sbs { grid-template-columns: 1fr; } }
`;
