import React, { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { listPublicArts } from "../actions/artActions";
import { FiShield, FiCheckCircle } from "react-icons/fi";

// Shown until real artworks load, or when the gallery is empty.
const FALLBACK = [
  { id: null, title: "Neutra", imageUrl: "eddd.png", user: { username: "Seth Armstrong" } },
  { id: null, title: "Gallery study", imageUrl: "b2b.jpg", user: { username: "ArtistryHub" } },
];

const onChain = (art) => ["REGISTERED", "ALREADY_REGISTERED"].includes(art?.chainStatus);

/** One artwork in a frosted glass case. Tilts toward the pointer. */
const Vitrine = ({ art, className }) => {
  const ref = useRef(null);

  const tilt = (e) => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--rx", `${(-y * 8).toFixed(2)}deg`);
    el.style.setProperty("--ry", `${(x * 10).toFixed(2)}deg`);
    el.style.setProperty("--gx", `${((x + 0.5) * 100).toFixed(0)}%`);
  };
  const reset = () => {
    ref.current?.style.removeProperty("--rx");
    ref.current?.style.removeProperty("--ry");
    ref.current?.style.removeProperty("--gx");
  };

  const body = (
    <>
      <div className="vitrine-frame">
        <img src={art.imageUrl} alt={art.title} loading="lazy" />
        <span className="vitrine-glare" aria-hidden="true" />
      </div>
      <div className="vitrine-label">
        <strong>{art.title}</strong>
        <span>{art.user?.username}</span>
        {art.id && (
          <span className={`vitrine-proof ${onChain(art) ? "is-chain" : ""}`}>
            {onChain(art) ? <FiShield /> : <FiCheckCircle />}
            {onChain(art) ? "Authorship on the blockchain" : "Checked for copies"}
          </span>
        )}
      </div>
    </>
  );

  return art.id ? (
    <Link ref={ref} to={`/art/${art.id}`} className={`vitrine prism-edge ${className}`} onMouseMove={tilt} onMouseLeave={reset}>
      {body}
    </Link>
  ) : (
    <div ref={ref} className={`vitrine prism-edge ${className}`} onMouseMove={tilt} onMouseLeave={reset}>
      {body}
    </div>
  );
};

const HeroSection = () => {
  const dispatch = useDispatch();
  const { publicArts = [] } = useSelector((state) => state.art);

  useEffect(() => {
    if (!publicArts.length) dispatch(listPublicArts());
  }, [dispatch, publicArts.length]);

  const live = publicArts.filter((a) => a.imageUrl && a.status !== "SOLD");
  const arts = (live.length >= 2 ? live : [...live, ...FALLBACK]).slice(0, 3);

  return (
    <section className="hero">
      <div className="hero-copy">
        <h1 className="hero-title">
          Original art,
          <br />
          with proof it's original.
        </h1>
        <p className="hero-lede">
          Every piece is checked for copies and registered to its artist before it goes on sale. If
          someone steals your work, you can claim it back.
        </p>
        <div className="hero-actions">
          <Link to="/artworks" className="btn-prism">
            Browse artworks
          </Link>
          <Link to="/verify" className="btn-glass">
            Verify an artwork
          </Link>
        </div>
      </div>

      <div className={`hero-stage count-${arts.length}`}>
        {arts.map((art, i) => (
          <Vitrine key={`${art.id}-${i}`} art={art} className={`pane-${i}`} />
        ))}
      </div>

      <style>{`
        .hero {
          max-width: 1200px;
          margin: 2.5rem auto 1rem;
          padding: 0 1.5rem;
          display: grid;
          grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
          gap: 3rem;
          align-items: center;
          min-height: 520px;
        }
        .hero-title {
          font-family: var(--font-display);
          font-weight: 500;
          font-size: clamp(2.3rem, 4.6vw, 3.9rem);
          line-height: 1.04;
          letter-spacing: -0.035em;
          margin: 0;
          color: var(--ink);
        }
        .hero-lede {
          font-size: 1.125rem;
          color: var(--ink-soft);
          margin: 1.5rem 0 2rem;
          max-width: 34rem;
        }
        .hero-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 0.75rem;
        }
        .hero-actions a {
          text-decoration: none;
        }

        .hero-stage {
          position: relative;
          height: 500px;
          perspective: 1200px;
        }
        .vitrine {
          position: absolute;
          display: block;
          width: 62%;
          padding: 12px 12px 14px;
          border-radius: var(--r-panel);
          background: var(--glass);
          backdrop-filter: var(--blur);
          -webkit-backdrop-filter: var(--blur);
          border: 1px solid var(--glass-line);
          box-shadow: var(--shadow-lift);
          text-decoration: none;
          color: var(--ink);
          transform: rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)) rotate(var(--rot, 0deg));
          transition: transform 0.25s ease-out, box-shadow 0.25s;
          will-change: transform;
        }
        .vitrine:hover {
          z-index: 5;
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.9), 0 34px 60px -22px rgba(43, 36, 120, 0.45);
        }
        .pane-0 { --rot: -3deg; left: 0; top: 40px; z-index: 3; }
        .pane-1 { --rot: 4deg; right: 0; top: 0; width: 54%; z-index: 2; }
        .pane-2 { --rot: 2deg; right: 6%; bottom: 0; width: 46%; z-index: 4; }
        .count-1 .pane-0 { left: 12%; width: 72%; }

        .vitrine-frame {
          position: relative;
          overflow: hidden;
          border-radius: var(--r-card);
          aspect-ratio: 4 / 3;
          background: var(--glass-soft);
        }
        .pane-1 .vitrine-frame { aspect-ratio: 3 / 4; }
        .vitrine-frame img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }
        /* light sliding over the glass as the case tilts */
        .vitrine-glare {
          position: absolute;
          inset: 0;
          background: linear-gradient(115deg, transparent 30%, rgba(255, 255, 255, 0.38) var(--gx, 40%), transparent 70%);
          mix-blend-mode: soft-light;
          pointer-events: none;
        }
        .vitrine-label {
          display: grid;
          gap: 0.1rem;
          padding: 0.7rem 0.4rem 0;
        }
        .vitrine-label strong {
          font-size: 0.98rem;
          font-weight: 700;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .vitrine-label > span {
          font-size: 0.85rem;
          color: var(--ink-soft);
        }
        .vitrine-proof {
          display: inline-flex !important;
          align-items: center;
          gap: 0.35rem;
          margin-top: 0.4rem;
          font-size: 0.78rem !important;
          font-weight: 600;
          color: var(--success) !important;
        }
        .vitrine-proof.is-chain {
          color: var(--accent) !important;
        }

        @media (max-width: 900px) {
          .hero {
            grid-template-columns: 1fr;
            gap: 2rem;
            margin-top: 1.5rem;
            min-height: 0;
          }
          .hero-stage {
            height: 380px;
          }
        }
        @media (max-width: 560px) {
          .hero-stage {
            height: 300px;
          }
          .pane-2 {
            display: none;
          }
          .vitrine-label > span:not(.vitrine-proof) {
            display: none;
          }
        }
      `}</style>
    </section>
  );
};

export default HeroSection;
