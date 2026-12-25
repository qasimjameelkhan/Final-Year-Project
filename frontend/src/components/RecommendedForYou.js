import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import ArtistBadge from "./ArtistBadge";

// "Recommended for you": personalised when logged in, trending for visitors.
const RecommendedForYou = ({ limit = 8 }) => {
  const [state, setState] = useState({ loading: true, arts: [], personalized: false });

  useEffect(() => {
    axios
      .get(`/api/v1/recommendations/for-you?limit=${limit}`, { withCredentials: true })
      .then(({ data }) => setState({ loading: false, arts: data.arts, personalized: data.personalized }))
      .catch(() => setState({ loading: false, arts: [], personalized: false }));
  }, [limit]);

  if (state.loading || !state.arts.length) return null;

  return (
    <section className="rfy">
      <div className="rfy-head">
        <h2>{state.personalized ? "Recommended for you" : "Trending now"}</h2>
        <p>
          {state.personalized
            ? "Picked from the artworks you viewed, saved and bought."
            : "Popular artworks this month. Browse a few and we'll learn your taste."}
        </p>
      </div>
      <div className="rfy-grid">
        {state.arts.map((art) => (
          <Link key={art.id} to={`/art/${art.id}`} className="rfy-card">
            <img src={art.imageUrl} alt={art.title} />
            <div className="rfy-body">
              <strong>{art.title}</strong>
              <span className="rfy-artist">
                {art.user?.username} <ArtistBadge level={art.user?.trustLevel} compact />
              </span>
              <span className="rfy-price">${art.price}</span>
              {state.personalized && art.reason && <span className="rfy-meta">{art.reason}</span>}
            </div>
          </Link>
        ))}
      </div>
      <style jsx>{`
        .rfy {
          max-width: 1200px;
          margin: 2.5rem auto;
          padding: 0 1.5rem;
        }
        .rfy-head h2 {
          font-size: 1.75rem;
          font-weight: 700;
          color: var(--ink);
        }
        .rfy-head p {
          color: var(--ink-soft);
          margin: 0.25rem 0 1.25rem;
        }
        .rfy-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
          gap: 1.25rem;
        }
        .rfy-card {
          background: var(--glass); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur);
          border-radius: var(--r-card);
          overflow: hidden;
          box-shadow: var(--shadow-soft);
          text-decoration: none;
          color: inherit;
          transition: transform 0.15s;
        }
        .rfy-card:hover {
          transform: translateY(-3px);
        }
        .rfy-card img {
          width: 100%;
          height: 180px;
          object-fit: cover;
        }
        .rfy-body {
          padding: 0.75rem;
          display: grid;
          gap: 0.2rem;
        }
        .rfy-artist {
          font-size: 0.85rem;
          color: var(--ink-soft);
        }
        .rfy-price {
          font-weight: 700;
          color: var(--ink);
          margin-top: 0.2rem;
        }
        .rfy-meta {
          font-size: 0.8rem;
          color: var(--ink-soft);
        }
        @media (max-width: 560px) {
          .rfy-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 0.75rem;
          }
          .rfy-card img {
            height: 130px;
          }
        }
      `}</style>
    </section>
  );
};

export default RecommendedForYou;
