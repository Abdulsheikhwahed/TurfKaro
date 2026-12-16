// Shared helpers for turning user/owner documents into safe public profiles.

const ROLE_PREFIX = {
  user: "USR",
  owner: "OWN",
  admin: "ADM",
};

// Permanent, human-friendly id derived from the Mongo _id so no extra field
// or migration is needed. The last 6 hex characters are stable for the
// lifetime of the document.
export const formatProfileId = (role, id) => {
  const digits = String(id || "").replace(/[^a-fA-F0-9]/g, "");
  const suffix = (digits.slice(-6) || "000000").toUpperCase();
  const prefix = ROLE_PREFIX[role] || ROLE_PREFIX.user;
  return `TK-${prefix}-${suffix}`;
};

export const toPublicUser = (user) => {
  if (!user) return null;
  const id = String(user._id || user.id || "");
  return {
    id,
    name: user.name || "",
    email: user.email || "",
    phone: user.phone || "",
    avatar: user.avatar || "",
    role: "user",
    profileId: formatProfileId("user", id),
    memberSince: user.createdAt || null,
  };
};

export const toPublicOwner = (owner) => {
  if (!owner) return null;
  const id = String(owner._id || owner.id || "");
  const role = owner.role === "admin" ? "admin" : "owner";
  return {
    id,
    name: owner.name || "",
    email: owner.email || "",
    phone: owner.phone || "",
    avatar: owner.avatar || "",
    role,
    profileId: formatProfileId(role, id),
    memberSince: owner.createdAt || null,
  };
};

const PHONE_PATTERN = /^[0-9+\-\s()]{7,20}$/;

export const normalizePhone = (value) => String(value ?? "").trim();

export const isValidPhone = (value) => PHONE_PATTERN.test(value);

export const normalizeName = (value) => String(value ?? "").trim();

export const isValidName = (value) =>
  value.length >= 2 && value.length <= 60 && /[A-Za-z]/.test(value);
