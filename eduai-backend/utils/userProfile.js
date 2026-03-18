function cleanText(value) {
  return String(value || '').trim();
}

function buildAvatarUrl(name, email) {
  const seed = cleanText(name) || cleanText(email) || 'Student';
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(seed)}&background=0f766e&color=ffffff&size=128`;
}

function resolveProfileImageUrl(profileImageUrl, name, email) {
  const custom = cleanText(profileImageUrl);
  if (custom) return custom;
  return buildAvatarUrl(name, email);
}

function toPublicUser(user = {}) {
  const raw = typeof user.toObject === 'function' ? user.toObject() : user;
  const id = raw.id || raw._id;
  return {
    id,
    _id: raw._id || id,
    name: cleanText(raw.name),
    email: cleanText(raw.email).toLowerCase(),
    profileImageUrl: resolveProfileImageUrl(raw.profileImageUrl, raw.name, raw.email),
    createdAt: raw.createdAt || null,
    updatedAt: raw.updatedAt || null,
  };
}

module.exports = {
  buildAvatarUrl,
  resolveProfileImageUrl,
  toPublicUser,
};
