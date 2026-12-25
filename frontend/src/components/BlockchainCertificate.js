import React, { useEffect, useState } from "react";
import axios from "axios";

const short = (hash) => (hash ? `${hash.slice(0, 10)}…${hash.slice(-6)}` : "");
const formatDate = (d) =>
  new Date(d).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

// Shows the on-chain proof of authorship for one artwork.
const BlockchainCertificate = ({ artId }) => {
  const [cert, setCert] = useState(null);
  const [enabled, setEnabled] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    axios
      .get(`/api/v1/arts/certificate/${artId}`)
      .then(({ data }) => {
        if (!active) return;
        setCert(data.certificate);
        setEnabled(data.enabled);
      })
      .catch(() => active && setCert(null))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [artId]);

  if (loading || !enabled || !cert) return null;

  const chain = cert.onChain;
  const removed = cert.listingStatus === "REMOVED";
  const corrected = cert.authorshipCorrected || chain?.corrections > 0;

  const pill = removed
    ? ["bad", "Removed: not the uploader's work"]
    : chain?.revoked
    ? ["bad", "Revoked"]
    : chain?.disputed
    ? ["warn", "Under dispute"]
    : chain
    ? ["ok", "Verified on blockchain"]
    : ["pending", cert.status === "PENDING" ? "Being recorded…" : "Not yet recorded"];

  return (
    <div className="chain-cert">
      <div className="chain-cert-header">
        <span className="chain-icon">⛓</span>
        <h2>Proof of Authorship</h2>
        <span className={`chain-pill ${pill[0]}`}>{pill[1]}</span>
      </div>

      {removed && (
        <p className="chain-text">
          This listing was removed after another artist proved it was their work. The blockchain
          record now names the real artist.
        </p>
      )}
      {chain?.disputed && (
        <p className="chain-text warn-text">
          Another artist has claimed this artwork. Sales are paused on the blockchain until a
          moderator decides.
        </p>
      )}
      {corrected && !removed && (
        <p className="chain-text ok-text">
          ✓ Authorship corrected after a dispute: the blockchain record was moved to the real
          artist. The correction is public and can be checked by anyone.
        </p>
      )}

      {chain && !removed && (
        <>
          <p className="chain-text">
            This artwork's digital fingerprint was permanently recorded on{" "}
            <strong>{formatDate(chain.registeredAt)}</strong>
            {chain.artistMatches ? ` by ${cert.artist}` : ""}. Anyone can check that
            this record has not been changed.
          </p>

          <div className="chain-grid">
            <span>Fingerprint (SHA-256)</span>
            <code title={chain.fileHash}>{short(chain.fileHash)}</code>
            <span>Image hash</span>
            <code>{chain.perceptualHash}</code>
            <span>Owner</span>
            <span>{chain.ownerIsArtist ? "Original artist" : `Collector (sold ${chain.saleCount}×)`}</span>
            <span>Transaction</span>
            {cert.explorerUrl ? (
              <a href={cert.explorerUrl} target="_blank" rel="noreferrer">
                {short(cert.txHash)} ↗
              </a>
            ) : (
              <code>{short(cert.txHash)}</code>
            )}
          </div>

          {chain.sales.length > 0 && (
            <div className="chain-history">
              <h3>Ownership history</h3>
              <ol>
                <li>First registered on ArtistryHub · {formatDate(chain.registeredAt)}</li>
                {chain.sales.map((s, i) =>
                  chain.correctedAt && new Date(s.timestamp) <= new Date(chain.correctedAt) ? (
                    <li key={i} className="cancelled">
                      Sold by the wrong uploader · {formatDate(s.timestamp)} (cancelled, buyer refunded)
                    </li>
                  ) : (
                    <li key={i}>Sold to a collector · {formatDate(s.timestamp)}</li>
                  )
                )}
                {chain.correctedAt && (
                  <li>Authorship corrected to the real artist · {formatDate(chain.correctedAt)}</li>
                )}
              </ol>
            </div>
          )}
        </>
      )}

      <style jsx>{`
        .chain-cert {
          margin-top: 2rem;
          padding: 1.25rem;
          border: 1px solid var(--line);
          border-radius: var(--r-card);
          background: linear-gradient(135deg, var(--accent-soft) 0%, #f8fafc 100%);
        }
        .chain-cert-header {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          flex-wrap: wrap;
          margin-bottom: 0.75rem;
        }
        .chain-cert-header h2 {
          font-size: 1.15rem;
          font-weight: 600;
          color: #1e1b4b;
          margin: 0;
        }
        .chain-icon {
          font-size: 1.2rem;
        }
        .chain-pill {
          margin-left: auto;
          font-size: 0.75rem;
          padding: 0.25rem 0.7rem;
          border-radius: 9999px;
          font-weight: 600;
        }
        .chain-pill.ok {
          background: var(--success-soft);
          color: var(--success);
        }
        .chain-pill.warn {
          background: var(--warn-soft);
          color: var(--warn-ink);
        }
        .chain-pill.bad {
          background: var(--danger-soft);
          color: var(--danger);
        }
        .warn-text {
          color: var(--warn-ink) !important;
        }
        .ok-text {
          color: var(--success) !important;
        }
        .chain-pill.pending {
          background: var(--glass-soft); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur);
          color: var(--ink);
        }
        .chain-text {
          color: var(--ink);
          font-size: 0.9rem;
          line-height: 1.5;
          margin-bottom: 0.75rem;
        }
        .chain-grid {
          display: grid;
          grid-template-columns: max-content 1fr;
          gap: 0.4rem 1rem;
          font-size: 0.85rem;
          color: var(--ink-soft);
        }
        .chain-grid code {
          font-family: monospace;
          color: #1e1b4b;
          word-break: break-all;
        }
        .chain-grid a {
          color: var(--accent-deep);
          font-family: monospace;
        }
        .chain-history {
          margin-top: 1rem;
        }
        .chain-history h3 {
          font-size: 0.95rem;
          font-weight: 600;
          margin-bottom: 0.4rem;
        }
        .chain-history .cancelled {
          text-decoration: line-through;
          color: var(--ink-soft);
        }
        .chain-history ol {
          padding-left: 1.2rem;
          list-style: decimal;
          font-size: 0.85rem;
          color: var(--ink-soft);
        }
      `}</style>
    </div>
  );
};

export default BlockchainCertificate;
