import React from "react";
import { Link, useLocation } from "react-router-dom";
import { FiGrid, FiFeather, FiUsers, FiSearch, FiUserCheck, FiFlag } from "react-icons/fi";

const SideBar = () => {
  const location = useLocation();

  const isActive = (path) => {
    return location.pathname === path;
  };

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <h2>Admin Panel</h2>
      </div>
      <div className="sidebar-menu">
        <Link
          to="/admin-dashboard"
          className={`menu-item ${
            isActive("/admin-dashboard") ? "active" : ""
          }`}
        >
          <FiGrid aria-hidden="true" />
          <span>Dashboard</span>
        </Link>
        <Link
          to="/artists-lists"
          className={`menu-item ${isActive("/artists-lists") ? "active" : ""}`}
        >
          <FiFeather aria-hidden="true" />
          <span>Artists</span>
        </Link>
        <Link
          to="/buyer-lists"
          className={`menu-item ${isActive("/buyer-lists") ? "active" : ""}`}
        >
          <FiUsers aria-hidden="true" />
          <span>Buyers</span>
        </Link>
        <Link
          to="/admin-reviews"
          className={`menu-item ${isActive("/admin-reviews") ? "active" : ""}`}
        >
          <FiSearch aria-hidden="true" />
          <span>Artwork Reviews</span>
        </Link>
        <Link
          to="/admin-artists"
          className={`menu-item ${isActive("/admin-artists") ? "active" : ""}`}
        >
          <FiUserCheck aria-hidden="true" />
          <span>Artist Verification</span>
        </Link>
        <Link
          to="/admin-disputes"
          className={`menu-item ${isActive("/admin-disputes") ? "active" : ""}`}
        >
          <FiFlag aria-hidden="true" />
          <span>Authorship Claims</span>
        </Link>
      </div>

      <style jsx>{`
        .sidebar {
          width: 222px;
          position: fixed;
          left: 14px;
          top: 92px;
          bottom: 14px;
          padding: 0.75rem;
          border-radius: var(--r-panel);
          background: var(--glass);
          backdrop-filter: var(--blur);
          -webkit-backdrop-filter: var(--blur);
          border: 1px solid var(--glass-line);
          box-shadow: var(--shadow-soft);
          box-sizing: border-box;
          overflow-y: auto;
          z-index: 50;
        }
        .sidebar-header {
          padding: 0.75rem 0.85rem 1rem;
        }
        .sidebar-header h2 {
          margin: 0;
          font-size: 1.05rem;
          color: var(--ink);
        }
        .sidebar-menu {
          display: grid;
          gap: 2px;
        }
        .menu-item {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.7rem 0.85rem;
          border-radius: var(--r-control);
          color: var(--ink-soft);
          font-weight: 600;
          font-size: 0.93rem;
          text-decoration: none;
          transition: background 0.15s, color 0.15s;
        }
        .menu-item svg {
          font-size: 1.05rem;
          flex-shrink: 0;
        }
        .menu-item:hover {
          background: rgba(255, 255, 255, 0.75);
          color: var(--ink);
        }
        .menu-item.active {
          background: #fff;
          color: var(--accent);
          box-shadow: 0 6px 16px -8px rgba(107, 78, 255, 0.45);
        }
        @media (max-width: 768px) {
          .sidebar {
            width: 60px;
            left: 8px;
            padding: 0.5rem;
          }
          .sidebar-header,
          .menu-item span {
            display: none;
          }
          .menu-item {
            justify-content: center;
            padding: 0.8rem 0;
          }
        }
      `}</style>
    </div>
  );
};

export default SideBar;
