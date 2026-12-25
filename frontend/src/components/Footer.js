import React from "react";
import { Link } from "react-router-dom";

const Footer = () => (
  <footer className="foot">
    <div className="foot-inner glass">
      <div className="foot-brand">
        <span className="foot-logo">ArtistryHub</span>
        <p>A marketplace for buyers and artists, where every artwork comes with proof of who made it.</p>
      </div>

      <nav className="foot-col" aria-label="Explore">
        <h4>Explore</h4>
        <Link to="/artworks">Artworks</Link>
        <Link to="/artists">Artists</Link>
        <Link to="/whatsnew">What's new</Link>
      </nav>

      <nav className="foot-col" aria-label="Trust and safety">
        <h4>Trust and safety</h4>
        <Link to="/verify">Verify an artwork</Link>
        <Link to="/auth">Sell your art</Link>
      </nav>

      <p className="foot-bottom">
        © {new Date().getFullYear()} ArtistryHub. Final Year Project, COMSATS University Islamabad, Abbottabad
        Campus.
      </p>
    </div>

    <style>{`
      .foot {
        padding: 0 1rem 1rem;
        margin-top: 4rem;
      }
      .foot-inner {
        max-width: 1200px;
        margin: 0 auto;
        padding: 2.25rem 2.5rem 1.5rem;
        border-radius: var(--r-panel);
        display: grid;
        grid-template-columns: 2fr 1fr 1fr;
        gap: 2rem;
      }
      .foot-logo {
        font-family: var(--font-display);
        font-weight: 600;
        font-size: 1.2rem;
        letter-spacing: -0.02em;
      }
      .foot-brand p {
        color: var(--ink-soft);
        font-size: 0.93rem;
        margin: 0.5rem 0 0;
        max-width: 26rem;
      }
      .foot-col {
        display: grid;
        align-content: start;
        gap: 0.45rem;
      }
      .foot-col h4 {
        font-size: 0.9rem;
        margin: 0 0 0.2rem;
      }
      .foot-col a {
        color: var(--ink-soft);
        text-decoration: none;
        font-size: 0.93rem;
        width: fit-content;
      }
      .foot-col a:hover {
        color: var(--accent);
      }
      .foot-bottom {
        grid-column: 1 / -1;
        margin: 0.5rem 0 0;
        padding-top: 1.25rem;
        border-top: 1px solid var(--line);
        font-size: 0.82rem;
        color: var(--ink-faint);
        max-width: none;
      }
      @media (max-width: 700px) {
        .foot-inner {
          grid-template-columns: 1fr 1fr;
          padding: 1.75rem;
        }
        .foot-brand {
          grid-column: 1 / -1;
        }
      }
    `}</style>
  </footer>
);

export default Footer;
