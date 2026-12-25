import React, { useEffect, useState } from "react";
import axios from "axios";

// Shows a seller's earnings that are still in the hold period.
const PendingEarnings = () => {
  const [data, setData] = useState(null);

  useEffect(() => {
    axios
      .get("/api/v1/wallet/earnings", { withCredentials: true })
      .then(({ data }) => setData(data))
      .catch(() => setData(null));
  }, []);

  if (!data || !data.holds.length) return null;
  const held = data.holds.filter((h) => h.status === "HELD");

  return (
    <div className="pending-card">
      <h2>Pending Earnings</h2>
      <p className="pending-sub">
        Money from sales is held for {data.holdDays} days before it reaches your balance, so buyers
        are protected if an artwork turns out to be stolen.
      </p>
      <div className="pending-amount">${data.pending.toFixed(2)}</div>
      {held.length > 0 && (
        <ul>
          {held.map((h) => (
            <li key={h.id}>
              <span>{h.order?.art?.title || `Order #${h.orderId}`}</span>
              <span>
                ${h.amount.toFixed(2)} · available {new Date(h.releaseAt).toLocaleDateString()}
              </span>
            </li>
          ))}
        </ul>
      )}
      <style jsx>{`
        .pending-card {
          background: var(--glass); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur);
          border-radius: var(--r-card);
          box-shadow: var(--shadow-soft);
          padding: 1.5rem;
          margin-bottom: 1.5rem;
        }
        .pending-card h2 {
          font-size: 1.2rem;
          font-weight: 600;
        }
        .pending-sub {
          color: var(--ink-soft);
          font-size: 0.85rem;
          margin: 0.25rem 0 0.75rem;
        }
        .pending-amount {
          font-size: 1.8rem;
          font-weight: 700;
          color: var(--warn-ink);
        }
        .pending-card ul {
          list-style: none;
          padding: 0;
          margin-top: 0.75rem;
        }
        .pending-card li {
          display: flex;
          justify-content: space-between;
          gap: 1rem;
          font-size: 0.85rem;
          padding: 0.4rem 0;
          border-top: 1px solid #f3f4f6;
        }
      `}</style>
    </div>
  );
};

export default PendingEarnings;
