import React from "react";
import ArtTile from "./ArtTile";

export const Recommendation = ({ latestArts }) => {
  return (
    <div className="latest-arts-container">
      <h2 className="section-title">You may also like</h2>
      <div className="arts-grid">
        {latestArts.map((art) => (
          <ArtTile key={art.id} art={art} />
        ))}
      </div>

      <style jsx>{`
        .latest-arts-container {
          max-width: 1280px;
          margin: 0 auto;
          padding: 3rem 1rem;
        }

        .section-title {
          font-size: 2.25rem;
          font-weight: bold;
          color: var(--ink);
          text-align: center;
          margin-bottom: 2.5rem;
        }

        .arts-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
          gap: 2rem;
        }

        .art-card {
          display: block;
          text-decoration: none;
          color: inherit;
          transition: transform 0.3s ease;
        }

        .art-card:hover {
          transform: translateY(-6px);
        }

        .art-image-container {
          position: relative;
          aspect-ratio: 1 / 1;
          overflow: hidden;
          border-radius: var(--r-card);
          box-shadow: var(--shadow-lift);
        }

        .art-image {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.4s ease;
        }

        .art-card:hover .art-image {
          transform: scale(1.05);
        }

        .art-overlay {
          position: absolute;
          inset: 0;
          background: linear-gradient(
            to top,
            rgba(0, 0, 0, 0.6),
            transparent 60%
          );
          display: flex;
          align-items: flex-end;
          padding: 1rem;
          opacity: 0;
          transition: opacity 0.3s ease;
        }

        .art-card:hover .art-overlay {
          opacity: 1;
        }

        .art-info {
          color: #fff;
          width: 100%;
        }

        .art-title {
          font-size: 1.25rem;
          font-weight: 600;
          margin-bottom: 0.5rem;
        }

        .artist-info {
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .artist-avatar {
          width: 28px;
          height: 28px;
          border-radius: 50%;
          object-fit: cover;
        }

        .artist-name {
          font-size: 0.9rem;
          font-weight: 500;
        }

        .art-meta {
          display: flex;
          justify-content: space-between;
          font-size: 0.85rem;
          margin-top: 0.5rem;
          opacity: 0.9;
        }

        .art-price {
          font-weight: 600;
          color: #facc15;
        }

        .status-badge {
          position: absolute;
          top: 0.75rem;
          right: 0.75rem;
          padding: 0.25rem 0.75rem;
          border-radius: 9999px;
          font-size: 0.75rem;
          font-weight: 600;
          z-index: 10;
          color: #fff;
        }

        .status-draft {
          background-color: var(--ink-soft);
        }

        .status-published,
        .status-live {
          background-color: var(--success);
        }

        .status-sold {
          background-color: var(--danger);
        }

        .status-default {
          background-color: var(--ink-soft);
        }
      `}</style>
    </div>
  );
};
