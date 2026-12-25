import React, { useState } from "react";
import { useSelector } from "react-redux";
import PortfolioList from "./ArtistDashboard/PortfolioList";
import UploadArtworks from "./ArtistDashboard/UploadArtworks";
import ArtList from "./ArtistDashboard/ArtList";
import EditProfile from "./ArtistDashboard/EditProfile";
import Claims from "./ArtistDashboard/Claims";
import ArtistVerification from "./ArtistDashboard/ArtistVerification";

const ArtistDashboard = () => {
  const [activeSection, setActiveSection] = useState("portfolio");
  const { error, user } = useSelector((state) => state.user);

  const [profile, setProfile] = useState({
    name: "",
    email: "",
    profilePic: null,
  });

  const renderSection = () => {
    switch (activeSection) {
      case "portfolio":
        return <PortfolioList />;
      case "upload":
        return <UploadArtworks />;
      case "artworks":
        return <ArtList />;
      case "editProfile":
        return <EditProfile />;
      case "claims":
        return <Claims />;
      case "verification":
        return <ArtistVerification />;
      default:
        return <p>Select an option from the dashboard.</p>;
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const title = e.target.title.value;
    const file = e.target.file.files[0];

    if (!file) {
      alert("Please select a file to upload.");
      return;
    }

    // You can add file upload logic here, e.g., uploading to a server
    alert(`Uploaded artwork: ${title}`);
  };

  const handleProfileSubmit = (e) => {
    e.preventDefault();
    const name = e.target.name.value;
    const email = e.target.email.value;
    const profilePic = e.target.profilePic.files[0];

    // Update the profile state
    setProfile({
      name,
      email,
      profilePic,
    });

    alert(`Profile updated for: ${name}`);
  };

  return (
    <div className="dashboard">
      {user.isVerifiedArtist === true ? (
        <div>
          <header className="ad-header">
            <h1>Your studio</h1>
            <p>Upload artworks, track their checks, and answer claims, all in one place.</p>
          </header>

          <nav className="ad-tabs" aria-label="Dashboard sections">
            <button
              className={`ad-tab ${
                activeSection === "portfolio" ? "active" : ""
              }`}
              onClick={() => setActiveSection("portfolio")}
            >
              My Portfolio
            </button>
            <button
              className={`ad-tab ${
                activeSection === "upload" ? "active" : ""
              }`}
              onClick={() => setActiveSection("upload")}
            >
              Upload Artworks
            </button>
            <button
              className={`ad-tab ${
                activeSection === "artworks" ? "active" : ""
              }`}
              onClick={() => setActiveSection("artworks")}
            >
              My Artworks
            </button>
            <button
              className={`ad-tab ${
                activeSection === "editProfile" ? "active" : ""
              }`}
              onClick={() => setActiveSection("editProfile")}
            >
              Edit Profile
            </button>
            <button
              className={`ad-tab ${
                activeSection === "claims" ? "active" : ""
              }`}
              onClick={() => setActiveSection("claims")}
            >
              Claims
            </button>
            <button
              className={`ad-tab ${
                activeSection === "verification" ? "active" : ""
              }`}
              onClick={() => setActiveSection("verification")}
            >
              Verification
            </button>
          </nav>

          <main className="ad-content">{renderSection()}</main>
        </div>
      ) : (
        <div className="not-verified-panel">
          <ArtistVerification />
        </div>
      )}
      <style jsx>{`
        .dashboard {
          color: var(--ink);
          max-width: 1200px;
          margin: 30px auto;
          padding: 0 1.5rem;
          box-sizing: border-box;
          min-height: ${user.isVerifiedArtist === true ? "70vh" : "30vh"};
        }

        .ad-header {
          padding: 0.5rem 0 1.25rem;
        }

        .ad-header h1 {
          font-size: clamp(1.7rem, 3vw, 2.3rem);
          margin: 0;
        }

        .ad-header p {
          color: var(--ink-soft);
          margin: 0.4rem 0 0;
        }

        .not-verified-panel {
          max-width: 1000px;
          margin: 1rem auto;
          background: var(--glass); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur);
          padding: 1.5rem;
          border-radius: var(--r-card);
        }

        .not-verified {
          font-size: 20px;
          text-align: center;
          padding: 20px;
        }

        .ad-tabs {
          display: flex;
          flex-wrap: wrap;
          gap: 4px;
          width: fit-content;
          max-width: 100%;
          padding: 5px;
          margin-bottom: 1.25rem;
          border-radius: 999px;
          background: var(--glass);
          backdrop-filter: var(--blur);
          -webkit-backdrop-filter: var(--blur);
          border: 1px solid var(--glass-line);
          box-shadow: var(--shadow-soft);
        }

        .ad-tab {
          padding: 0.55rem 1.1rem;
          border: none;
          border-radius: 999px;
          background: none;
          color: var(--ink-soft);
          font-weight: 700;
          font-size: 0.92rem;
          transition: background 0.15s, color 0.15s;
        }

        .ad-tab:hover {
          color: var(--ink);
          background: rgba(255, 255, 255, 0.7);
        }

        .ad-tab.active {
          background: #fff;
          color: var(--accent);
          box-shadow: 0 6px 16px -8px rgba(107, 78, 255, 0.45);
        }

        .ad-content {
          padding: 1.75rem;
          border-radius: var(--r-panel);
          background: var(--glass);
          backdrop-filter: var(--blur);
          -webkit-backdrop-filter: var(--blur);
          border: 1px solid var(--glass-line);
          box-shadow: var(--shadow-soft);
        }

        .form {
          display: flex;
          flex-direction: column;
          gap: 15px;
        }

        .form-label {
          display: flex;
          flex-direction: column;
        }

        .form-label span {
          margin-bottom: 5px;
          color: var(--ink-soft);
          font-weight: bold;
        }

        .input {
          padding: 10px;
          border: 1px solid var(--line);
          border-radius: 10px;
        }

        .btn-submit {
          padding: 10px 15px;
          border: none;
          background: var(--prism);
          color: white;
          border-radius: 10px;
          cursor: pointer;
          transition: background 0.3s;
          font-weight: bold;
        }

        .btn-submit:hover {
          filter: brightness(1.06);
        }

        .artwork-cards {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 20px;
        }

      `}</style>
    </div>
  );
};

export default ArtistDashboard;
