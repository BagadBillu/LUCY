export default function Logo({ size = 36 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="14" fill="#0b3d2e" />
      <path d="M32 52V30" stroke="#e9c46a" strokeWidth="4" strokeLinecap="round" />
      <path d="M32 34c-10 0-16-7-16-17 10 0 16 7 16 17z" fill="#3ccf8e" />
      <path d="M32 30c0-9 6-15 16-15 0 9-6 15-16 15z" fill="#e9c46a" />
    </svg>
  );
}
