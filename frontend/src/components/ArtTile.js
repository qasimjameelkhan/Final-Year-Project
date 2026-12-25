import React from "react";
import { Link } from "react-router-dom";
import ArtistBadge from "./ArtistBadge";

const STATUS = {
  SOLD: { text: "Sold", tone: "sold" },
  DRAFT: { text: "Draft", tone: "draft" },
  UNDER_REVIEW: { text: "In review", tone: "draft" },
  DISPUTED: { text: "Disputed", tone: "sold" },
};

/** An artwork in a glass case: image framed inside, details always visible underneath. */
const ArtTile = ({ art }) => {
  const status = STATUS[art.status];
  return (
    <Link to={`/art/${art.id}`} className="at-card">
      <div className="at-frame">
        <img src={art.imageUrl} alt={art.title} loading="lazy" />
        {status && <span className={`at-status at-${status.tone}`}>{status.text}</span>}
      </div>
      <div className="at-body">
        <strong className="at-title">{art.title}</strong>
        <span className="at-artist">
          {art.user?.username}
          {art.user?.trustLevel && <ArtistBadge level={art.user.trustLevel} compact />}
        </span>
        <span className="at-price">${art.price}</span>
      </div>

      <style>{`
        .at-card {
          display: block;
          padding: 10px 10px 14px;
          border-radius: var(--r-card);
          background: var(--glass);
          backdrop-filter: var(--blur);
          -webkit-backdrop-filter: var(--blur);
          border: 1px solid var(--glass-line);
          box-shadow: var(--shadow-soft);
          color: var(--ink);
          text-decoration: none;
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }
        .at-card:hover {
          transform: translateY(-3px);
          box-shadow: var(--shadow-lift);
        }
        .at-frame {
          position: relative;
          aspect-ratio: 1 / 1;
          overflow: hidden;
          border-radius: calc(var(--r-card) - 6px);
          background: var(--glass-soft);
        }
        .at-frame img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }
        .at-status {
          position: absolute;
          top: 10px;
          right: 10px;
          padding: 0.2rem 0.65rem;
          border-radius: 999px;
          font-size: 0.75rem;
          font-weight: 700;
          color: #fff;
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
        }
        .at-sold {
          background: rgba(226, 68, 92, 0.85);
        }
        .at-draft {
          background: rgba(23, 25, 51, 0.6);
        }
        .at-body {
          display: grid;
          gap: 0.15rem;
          padding: 0.75rem 0.35rem 0;
        }
        .at-title {
          font-weight: 700;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .at-artist {
          display: flex;
          align-items: center;
          gap: 0.4rem;
          font-size: 0.86rem;
          color: var(--ink-soft);
        }
        .at-price {
          margin-top: 0.25rem;
          font-weight: 700;
        }
      `}</style>
    </Link>
  );
};

export default ArtTile;
