import React, { useMemo, useState } from 'react';

function initialsFromName(name = '') {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0][0]?.toUpperCase() || 'U';
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
}

export default function Avatar({
  src = '',
  name = 'User',
  size = 36,
  className = '',
}) {
  const [failed, setFailed] = useState(false);
  const initials = useMemo(() => initialsFromName(name), [name]);
  const showImage = Boolean(src) && !failed;

  return (
    <span
      className={`avatar ${className}`.trim()}
      style={{ width: `${size}px`, height: `${size}px` }}
      title={name}
      aria-label={`${name} profile`}
    >
      {showImage ? (
        <img
          src={src}
          alt={name}
          className="avatar-img"
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="avatar-fallback">{initials}</span>
      )}
    </span>
  );
}
