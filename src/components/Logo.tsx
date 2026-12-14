export function Logo() {
  return (
    <span className="logo">
      <svg width="40" height="40" viewBox="0 0 64 64" aria-hidden="true">
        <rect width="64" height="64" rx="16" fill="#2a8c4a" />
        <rect x="12" y="14" width="10" height="36" rx="3" fill="#cfe0ff" />
        <rect x="27" y="34" width="10" height="10" rx="2.5" fill="#ffb366" />
        <rect x="27" y="22" width="10" height="10" rx="2.5" fill="#ffb366" />
        <path d="M42 46l10-28" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
        <circle cx="45" cy="22" r="4" fill="#fff" />
        <circle cx="51" cy="44" r="4" fill="#fff" />
      </svg>
      <span className="logo-text">Læringsbasen</span>
    </span>
  )
}
