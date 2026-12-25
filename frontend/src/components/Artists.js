import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { listPublicArtists } from "../actions/usersAction";
import { useNavigate } from "react-router-dom";
import ArtistBadge from "./ArtistBadge";
const defaultImage = "/default-avatar.png";

const Artists = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { publicArtists, loading, error } = useSelector(
    (state) => state.allArtists
  );
  const [selectedArtist, setSelectedArtist] = useState(null);

  useEffect(() => {
    dispatch(listPublicArtists());
  }, [dispatch]);

  const handleViewPortfolio = (artist) => {
    setSelectedArtist(artist);
  };

  const handleClosePortfolio = () => {
    setSelectedArtist(null);
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Loading artists...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-container">
        <p>Error loading artists: {error}</p>
      </div>
    );
  }

  const handleNewChat = (artist) => {
    navigate(`/chat?receiverId=${artist.userid}`);
  };

  return (
    <div className="artists-container">
      <h1 className="page-title">Our Artists</h1>
      <p className="page-subtitle">
        Discover talented artists and their amazing works
      </p>

      <div className="artists-grid">
        {publicArtists?.map((artist) => (
          <div key={artist.userid} className="artist-card">
            <div className="artist-image-container">
              {artist.profileImage ? (
                <img
                  src={artist.profileImage}
                  alt={artist.username}
                  className="artist-image"
                  onError={(e) => {
                    e.target.src = defaultImage;
                  }}
                />
              ) : (
                <div
                  className="artist-monogram"
                  aria-hidden="true"
                  style={{ filter: `hue-rotate(${([...(artist.username || "")].reduce((h, c) => h + c.charCodeAt(0), 0) % 100) - 50}deg)` }}
                >
                  {(artist.username || "?").charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <div className="artist-info">
              <h3 className="artist-name">
                {artist.username} <ArtistBadge level={artist.trustLevel} compact />
              </h3>
              <p className="artist-bio">
                {artist.type === "ARTIST" ? "Artist" : "User"}
              </p>
              <div className="artist-stats">
                <span className="stat">
                  <strong>
                    {artist.isVerifiedArtist ? "Verified" : "Not Verified"}
                  </strong>
                </span>
              </div>
              <div className="artist-actions-buttons">
                <button
                  className="portfolio-button"
                  onClick={() => handleViewPortfolio(artist)}
                >
                  View Portfolio
                </button>
                <button
                  className="portfolio-button"
                  onClick={() => handleNewChat(artist)}
                >
                  Chat
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {selectedArtist && (
        <div className="portfolio-modal">
          <div className="portfolio-content">
            <button className="close-button" onClick={handleClosePortfolio}>
              ×
            </button>
            <div className="portfolio-header">
              <h2>{selectedArtist.username}'s Portfolio</h2>
              <p className="artist-type">
                {selectedArtist.type === "ARTIST" ? "Artist" : "User"}
                {selectedArtist.isVerifiedArtist && (
                  <span className="verified-badge">Verified</span>
                )}
              </p>
            </div>
            <div className="portfolio-grid">
              {selectedArtist.portfolio?.length > 0 ? (
                selectedArtist.portfolio.map((item, index) => (
                  <div key={index} className="portfolio-item">
                    <div className="portfolio-image-container">
                      <img
                        src={
                          item.image ||
                          "/images/albert-dera-ILip77SbmOE-unsplash.jpg"
                        }
                        alt={`Portfolio item ${index + 1}`}
                        onError={(e) => {
                          e.target.src =
                            "/images/albert-dera-ILip77SbmOE-unsplash.jpg";
                        }}
                      />
                    </div>
                    <div className="portfolio-item-info">
                      <h4>Portfolio Item {index + 1}</h4>
                      <p>
                        Uploaded on:{" "}
                        {new Date(item.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="no-portfolio">
                  <p>No portfolio items available yet</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .artist-monogram {
          position: absolute;
          inset: 0;
          display: grid;
          place-items: center;
          font-family: var(--font-display);
          font-size: 4.5rem;
          font-weight: 500;
          color: rgba(255, 255, 255, 0.92);
          background:
            radial-gradient(circle at 30% 25%, rgba(255, 255, 255, 0.45), transparent 55%),
            linear-gradient(135deg, #8b74ff 0%, #6aa8ff 55%, #5fd3e6 100%);
        }
        .artists-container {
          max-width: 1200px;
          margin: 0 auto;
          padding: 2rem;
        }

        .page-title {
          font-size: 2.5rem;
          color: var(--ink);
          text-align: center;
          margin-bottom: 0.5rem;
        }

        .page-subtitle {
          font-size: 1.1rem;
          color: var(--ink-soft);
          text-align: center;
          margin-bottom: 2rem;
        }

        .artists-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
          gap: 2rem;
          padding: 1rem;
        }

        .artist-card {
          background: var(--glass); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur);
          border-radius: var(--r-card);
          overflow: hidden;
          box-shadow: var(--shadow-soft);
          transition: transform 0.3s ease, box-shadow 0.3s ease;
        }

        .artist-card:hover {
          transform: translateY(-5px);
          box-shadow: var(--shadow-lift);
        }

        .artist-image-container {
          position: relative;
          padding-top: 100%;
          background: var(--glass-soft); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur);
        }

        .artist-actions-buttons {
          display: flex;
          flex-direction: row;
          gap: 10px;
          margin-top: 10px;
        }

        .artist-image {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .artist-info {
          padding: 1.5rem;
        }

        .artist-name {
          font-size: 1.5rem;
          color: var(--ink);
          margin-bottom: 0.5rem;
        }

        .artist-bio {
          color: var(--ink-soft);
          margin-bottom: 1rem;
          display: -webkit-box;
          -webkit-line-clamp: 3;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .artist-stats {
          display: flex;
          gap: 1rem;
          margin-bottom: 1rem;
        }

        .stat {
          color: var(--ink-soft);
        }

        .stat strong {
          color: var(--ink);
        }

        .portfolio-button {
          width: 100%;
          padding: 0.75rem;
          background: var(--prism);
          color: white;
          border: none;
          border-radius: var(--r-control);
          font-weight: 500;
          cursor: pointer;
          transition: all 0.3s ease;
        }

        .portfolio-button:hover {
          transform: translateY(-2px);
          box-shadow: var(--shadow-soft);
        }

        .portfolio-modal {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(23, 25, 51, 0.35); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
          display: flex;
          justify-content: center;
          align-items: center;
          z-index: 1000;
          backdrop-filter: blur(5px);
        }

        .portfolio-content {
          background: var(--glass); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur);
          padding: 2rem;
          border-radius: var(--r-card);
          max-width: 90%;
          max-height: 90vh;
          overflow-y: auto;
          position: relative;
          box-shadow: var(--shadow-lift);
        }

        .portfolio-header {
          text-align: center;
          margin-bottom: 2rem;
          padding-bottom: 1rem;
          border-bottom: 1px solid var(--line);
        }

        .portfolio-header h2 {
          font-size: 2rem;
          color: var(--ink);
          margin-bottom: 0.5rem;
        }

        .artist-type {
          color: var(--ink-soft);
          font-size: 1.1rem;
        }

        .verified-badge {
          background: var(--success);
          color: white;
          padding: 0.25rem 0.75rem;
          border-radius: 20px;
          font-size: 0.9rem;
          margin-left: 0.5rem;
        }

        .portfolio-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
          gap: 1.5rem;
          padding: 1rem;
        }

        .portfolio-item {
          background: var(--glass-soft); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur);
          border-radius: var(--r-card);
          overflow: hidden;
          box-shadow: var(--shadow-soft);
          transition: transform 0.3s ease;
        }

        .portfolio-item:hover {
          transform: translateY(-5px);
        }

        .portfolio-image-container {
          position: relative;
          padding-top: 75%;
          background: var(--glass-soft); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur);
        }

        .portfolio-image-container img {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .portfolio-item-info {
          padding: 1rem;
        }

        .portfolio-item-info h4 {
          color: var(--ink);
          margin-bottom: 0.5rem;
          font-size: 1.1rem;
        }

        .portfolio-item-info p {
          color: var(--ink-soft);
          font-size: 0.9rem;
        }

        .no-portfolio {
          text-align: center;
          padding: 2rem;
          color: var(--ink-soft);
          grid-column: 1 / -1;
        }

        .close-button {
          position: absolute;
          top: 1rem;
          right: 1rem;
          background: none;
          border: none;
          font-size: 1.5rem;
          cursor: pointer;
          color: var(--ink-soft);
          width: 40px;
          height: 40px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          transition: all 0.3s ease;
        }

        .close-button:hover {
          background: var(--glass-soft); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur);
          color: var(--ink);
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

        @media (max-width: 768px) {
          .artists-grid {
            grid-template-columns: 1fr;
          }

          .portfolio-content {
            max-width: 95%;
            padding: 1rem;
          }

          .portfolio-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
};

export default Artists;
