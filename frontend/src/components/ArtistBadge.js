import React from "react";

const LEVELS = {
  VERIFIED: { icon: "✓", label: "Verified Artist", bg: "var(--success-soft)", fg: "#065f46" },
  NEW: { icon: "●", label: "New Artist", bg: "var(--warn-soft)", fg: "#92400e" },
  RESTRICTED: { icon: "!", label: "Limited", bg: "var(--danger-soft)", fg: "#991b1b" },
};

// Trust badge shown next to an artist's name.
const ArtistBadge = ({ level, instagram, score, compact = false }) => {
  const l = LEVELS[level];
  if (!l) return null;
  return (
    <span
      title={score != null ? `Trust score ${score}/100` : l.label}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
        background: l.bg,
        color: l.fg,
        borderRadius: 9999,
        padding: compact ? "0 6px" : "2px 10px",
        fontSize: compact ? 11 : 12,
        fontWeight: 600,
        verticalAlign: "middle",
        whiteSpace: "nowrap",
      }}
    >
      {l.icon} {compact && level === "VERIFIED" ? "" : l.label}
      {!compact && instagram && (
        <a
          href={`https://instagram.com/${instagram}`}
          target="_blank"
          rel="noreferrer"
          style={{ color: l.fg, fontWeight: 400, marginLeft: 4 }}
        >
          @{instagram}
        </a>
      )}
    </span>
  );
};

export default ArtistBadge;
