import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { listPublicArts } from "../actions/artActions";
import ArtTile from "./ArtTile";

const LatestArts = () => {
  const dispatch = useDispatch();
  const { publicArts, loading, error } = useSelector((state) => state.art);

  useEffect(() => {
    dispatch(listPublicArts());
  }, [dispatch]);

  // Get the latest 20 arts
  const latestArts = publicArts.slice(0, 20);

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Loading latest artworks...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-container">
        <p>Error loading artworks: {error}</p>
      </div>
    );
  }

  return (
    <div className="latest-arts-container">
      <h2 className="section-title">Latest Artworks</h2>
      <div className="arts-grid">
        {latestArts.map((art) => (
          <ArtTile key={art.id} art={art} />
        ))}
      </div>

      <style jsx>{`
        .latest-arts-container {
          max-width: 1200px;
          margin: 0 auto;
          padding: 2rem;
        }

        .section-title {
          font-size: 2rem;
          color: var(--ink);
          margin-bottom: 2rem;
          text-align: center;
        }

        .arts-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: 2rem;
          padding: 1rem;
        }

        .art-card {
          text-decoration: none;
          color: inherit;
          transition: transform 0.3s ease;
        }

        .art-card:hover {
          transform: translateY(-5px);
        }

        .art-image-container {
          position: relative;
          padding-top: 100%;
          border-radius: var(--r-control);
          overflow: hidden;
          box-shadow: var(--shadow-soft);
        }

        .art-image {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.3s ease;
        }

        .art-overlay {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(23, 25, 51, 0.35); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
          opacity: 0;
          transition: opacity 0.3s ease;
          display: flex;
          align-items: flex-end;
          padding: 1rem;
        }

        .art-card:hover .art-overlay {
          opacity: 1;
        }

        .art-info {
          color: white;
          width: 100%;
        }

        .art-title {
          font-size: 1.2rem;
          margin-bottom: 0.5rem;
          font-weight: 600;
        }

        .artist-info {
          display: flex;
          align-items: center;
          margin-bottom: 0.5rem;
        }

        .artist-avatar {
          width: 24px;
          height: 24px;
          border-radius: 50%;
          margin-right: 8px;
          object-fit: cover;
        }

        .artist-name {
          font-size: 0.9rem;
          opacity: 0.9;
        }

        .art-meta {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-top: 0.5rem;
        }

        .art-date {
          font-size: 0.8rem;
          opacity: 0.8;
        }

        .art-price {
          font-size: 1rem;
          font-weight: 600;
        }

        .status-badge {
          position: absolute;
          top: 1rem;
          right: 1rem;
          padding: 0.25rem 0.75rem;
          border-radius: 9999px;
          font-size: 0.75rem;
          font-weight: 500;
          color: white;
          z-index: 2;
        }

        .status-draft {
          background-color: var(--ink-soft);
        }

        .status-published {
          background-color: var(--success);
        }

        .status-sold {
          background-color: var(--danger);
        }

        .status-default {
          background-color: var(--ink-soft);
        }

        .loading-container {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 300px;
        }

        .loading-spinner {
          width: 40px;
          height: 40px;
          border: 4px solid #f3f3f3;
          border-top: 4px solid var(--accent);
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin-bottom: 1rem;
        }

        @keyframes spin {
          0% {
            transform: rotate(0deg);
          }
          100% {
            transform: rotate(360deg);
          }
        }

        .error-container {
          text-align: center;
          padding: 2rem;
          color: var(--danger);
          background: var(--danger-soft);
          border-radius: var(--r-control);
          margin: 2rem auto;
          max-width: 600px;
        }

        .add-to-cart-button {
          width: 100%;
          padding: 0.75rem;
          background: var(--prism);
          color: white;
          border: none;
          border-radius: var(--r-control);
          font-weight: 500;
          cursor: pointer;
          transition: all 0.3s ease;
          margin-top: 1rem;
        }

        .add-to-cart-button:hover {
          background: var(--accent-deep);
          transform: translateY(-2px);
        }

        .add-to-cart-button:active {
          transform: translateY(0);
        }
      `}</style>
    </div>
  );
};

export default LatestArts;
