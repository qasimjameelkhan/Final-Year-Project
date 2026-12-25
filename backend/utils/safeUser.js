// Remove private fields before a user record leaves the server.
const PRIVATE_FIELDS = ["password", "socialCode", "verificationReport", "instagramUserId"];

const safeUser = (user, { keep = [] } = {}) => {
  if (!user || typeof user !== "object") return user;
  const out = { ...user };
  for (const f of PRIVATE_FIELDS) if (!keep.includes(f)) delete out[f];
  return out;
};

/** Safe fields to `select` when including a user in a public response */
const PUBLIC_USER_SELECT = {
  userid: true,
  username: true,
  email: true,
  images: true,
  type: true,
  isVerifiedArtist: true,
  trustScore: true,
  trustLevel: true,
  instagramUsername: true,
  createdAt: true,
};

module.exports = { safeUser, PUBLIC_USER_SELECT };
