import React, { useState, useRef, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { userLogOut } from "../actions/userAction";
import {
  FaShoppingCart,
  FaWallet,
  FaUserCircle,
  FaChevronDown,
} from "react-icons/fa";
import { MdDashboard } from "react-icons/md";
import { IoLogOut } from "react-icons/io5";
import { IoChatbox } from "react-icons/io5";
import { FiMenu, FiX } from "react-icons/fi";

const Navbar = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user, isAuthenticated } = useSelector((state) => state.user);
  const location = useLocation();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef(null);
  const { cartItems } = useSelector((state) => state.cart);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      setIsDropdownOpen(false);
      setMenuOpen(false);
      dispatch(userLogOut());
      navigate("/auth");
    } catch (error) {
      console.error("Error logging out:", error);
    }
  };

  const cartQuantity = cartItems.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + "/");
  const dashboardPath =
    user?.type === "ARTIST" ? "/artist-dashboard" : user?.type === "BUYER" ? "/buyer-dashboard" : "/admin-dashboard";
  const links = [
    { to: "/whatsnew", label: "What's new" },
    { to: "/artists", label: "Artists" },
    { to: "/artworks", label: "Artworks" },
    { to: "/verify", label: "Verify" },
  ];

  return (
    <header className="topnav-shell">
      <nav className="topnav glass-strong" aria-label="Main">
        <Link to="/" className="topnav-logo" onClick={() => setMenuOpen(false)}>
          <svg className="topnav-mark" viewBox="0 0 32 32" aria-hidden="true">
            <defs>
              <linearGradient id="navPrism" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#6b4eff" />
                <stop offset="1" stopColor="#1fb5d6" />
              </linearGradient>
            </defs>
            <rect x="6" y="6" width="20" height="20" rx="6" transform="rotate(45 16 16)" fill="url(#navPrism)" />
            <rect x="11" y="11" width="10" height="10" rx="3" transform="rotate(45 16 16)" fill="rgba(255,255,255,0.55)" />
          </svg>
          ArtistryHub
        </Link>

        <button
          className="topnav-burger"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <FiX /> : <FiMenu />}
        </button>

        <div className={`topnav-links ${menuOpen ? "open" : ""}`}>
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className={`topnav-link ${isActive(l.to) ? "active" : ""}`}
              aria-current={isActive(l.to) ? "page" : undefined}
              onClick={() => setMenuOpen(false)}
            >
              {l.label}
            </Link>
          ))}

          {isAuthenticated ? (
            <div className="topnav-tools">
              <Link to="/chat" className="topnav-icon" aria-label="Messages" title="Messages">
                <IoChatbox />
              </Link>
              {user?.type === "BUYER" && (
                <>
                  <Link to="/cart" className="topnav-icon" aria-label="Cart" title="Cart">
                    <FaShoppingCart />
                    {cartQuantity > 0 && <span className="cart-quantity">{cartQuantity}</span>}
                  </Link>
                  <Link to="/wallet" className="topnav-icon" aria-label="Wallet" title="Wallet">
                    <FaWallet />
                  </Link>
                </>
              )}
              <div ref={dropdownRef} className="topnav-profile">
                <button
                  className="topnav-user"
                  aria-haspopup="menu"
                  aria-expanded={isDropdownOpen}
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                >
                  <FaUserCircle />
                  <span>{user?.username || "Profile"}</span>
                  <FaChevronDown className={`topnav-chev ${isDropdownOpen ? "up" : ""}`} />
                </button>
                {isDropdownOpen && (
                  <div className="topnav-menu glass-strong" role="menu">
                    <Link to={dashboardPath} role="menuitem" onClick={() => { setIsDropdownOpen(false); setMenuOpen(false); }}>
                      <MdDashboard /> Dashboard
                    </Link>
                    {user?.type === "BUYER" && (
                      <>
                        <Link to="/cart" role="menuitem" onClick={() => { setIsDropdownOpen(false); setMenuOpen(false); }}>
                          <FaShoppingCart /> Cart
                        </Link>
                        <Link to="/wallet" role="menuitem" onClick={() => { setIsDropdownOpen(false); setMenuOpen(false); }}>
                          <FaWallet /> Wallet
                        </Link>
                      </>
                    )}
                    <button role="menuitem" onClick={handleLogout}>
                      <IoLogOut /> Log out
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <Link to="/auth" className="btn-prism topnav-cta" onClick={() => setMenuOpen(false)}>
              Log in or sign up
            </Link>
          )}
        </div>
      </nav>

      <style>{`
        .topnav-shell {
          position: sticky;
          top: 0;
          z-index: 1000;
          padding: 12px 1rem 0;
        }
        .topnav {
          max-width: 1200px;
          margin: 0 auto;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 1rem;
          padding: 0.55rem 0.65rem 0.55rem 1.1rem;
          border-radius: 999px;
        }
        .topnav-logo {
          display: flex;
          align-items: center;
          gap: 0.55rem;
          font-family: var(--font-display);
          font-weight: 600;
          font-size: 1.15rem;
          letter-spacing: -0.02em;
          color: var(--ink);
          text-decoration: none;
        }
        .topnav-mark {
          width: 28px;
          height: 28px;
        }
        .topnav-links {
          display: flex;
          align-items: center;
          gap: 0.25rem;
        }
        .topnav-link {
          padding: 0.55rem 0.95rem;
          border-radius: 999px;
          color: var(--ink-soft);
          font-weight: 600;
          font-size: 0.95rem;
          text-decoration: none;
          transition: background 0.15s, color 0.15s;
        }
        .topnav-link:hover {
          color: var(--ink);
          background: rgba(255, 255, 255, 0.7);
        }
        .topnav-link.active {
          color: var(--accent);
          background: #fff;
          box-shadow: 0 4px 14px -6px rgba(107, 78, 255, 0.35);
        }
        .topnav-tools {
          display: flex;
          align-items: center;
          gap: 0.25rem;
          margin-left: 0.5rem;
          padding-left: 0.75rem;
          border-left: 1px solid var(--line);
        }
        .topnav-icon {
          position: relative;
          display: grid;
          place-items: center;
          width: 40px;
          height: 40px;
          border-radius: 50%;
          color: var(--ink-soft);
          font-size: 1.1rem;
          transition: background 0.15s, color 0.15s;
        }
        .topnav-icon:hover {
          background: #fff;
          color: var(--accent);
        }
        .cart-quantity {
          position: absolute;
          top: 3px;
          right: 1px;
          min-width: 17px;
          height: 17px;
          padding: 0 4px;
          display: grid;
          place-items: center;
          border-radius: 999px;
          background: var(--prism);
          color: #fff;
          font-size: 0.68rem;
          font-weight: 700;
          box-sizing: border-box;
        }
        .topnav-profile {
          position: relative;
        }
        .topnav-user {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.45rem 0.8rem 0.45rem 0.6rem;
          border-radius: 999px;
          border: 1px solid var(--glass-line);
          background: rgba(255, 255, 255, 0.7);
          color: var(--ink);
          font-weight: 600;
          font-size: 0.92rem;
        }
        .topnav-user svg:first-child {
          font-size: 1.35rem;
          color: var(--accent);
        }
        .topnav-chev {
          font-size: 0.7rem;
          color: var(--ink-faint);
          transition: transform 0.2s;
        }
        .topnav-chev.up {
          transform: rotate(180deg);
        }
        .topnav-menu {
          position: absolute;
          right: 0;
          top: calc(100% + 10px);
          min-width: 210px;
          padding: 0.4rem;
          border-radius: var(--r-card);
          display: grid;
          gap: 2px;
          animation: topnavMenu 0.16s ease-out;
        }
        @keyframes topnavMenu {
          from { opacity: 0; transform: translateY(-6px); }
        }
        .topnav-menu a,
        .topnav-menu button {
          display: flex;
          align-items: center;
          gap: 0.7rem;
          width: 100%;
          padding: 0.7rem 0.85rem;
          border: none;
          border-radius: var(--r-control);
          background: none;
          color: var(--ink);
          font-size: 0.93rem;
          font-weight: 600;
          text-align: left;
          text-decoration: none;
        }
        .topnav-menu a:hover,
        .topnav-menu button:hover {
          background: var(--accent-soft);
          color: var(--accent);
        }
        .topnav-menu svg {
          font-size: 1.1rem;
        }
        .topnav-cta {
          margin-left: 0.5rem;
          text-decoration: none;
          padding: 0.6rem 1.2rem;
          font-size: 0.92rem;
        }
        .topnav-burger {
          display: none;
          width: 42px;
          height: 42px;
          border-radius: 50%;
          border: 1px solid var(--glass-line);
          background: rgba(255, 255, 255, 0.7);
          color: var(--ink);
          font-size: 1.25rem;
          place-items: center;
        }

        @media (max-width: 920px) {
          .topnav-burger {
            display: grid;
          }
          .topnav-links {
            display: none;
            position: absolute;
            left: 1rem;
            right: 1rem;
            top: calc(100% + 8px);
            flex-direction: column;
            align-items: stretch;
            gap: 2px;
            padding: 0.6rem;
            border-radius: var(--r-card);
            /* solid: a blur can't work inside the already-blurred bar */
            background: #fff;
            border: 1px solid var(--glass-line);
            box-shadow: var(--shadow-lift);
          }
          .topnav-links.open {
            display: flex;
          }
          .topnav-link {
            border-radius: var(--r-control);
          }
          .topnav-tools {
            margin: 0.4rem 0 0;
            padding: 0.6rem 0 0;
            border-left: none;
            border-top: 1px solid var(--line);
            flex-wrap: wrap;
          }
          .topnav-profile {
            margin-left: auto;
          }
          .topnav-cta {
            margin: 0.4rem 0 0;
            text-align: center;
          }
        }
      `}</style>
    </header>
  );
};

export default Navbar;