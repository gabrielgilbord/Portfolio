export default function Logo({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="1" y="1" width="30" height="30" rx="7" fill="#0e0f12" />
      <path d="M21.5 11.2A7 7 0 1 0 23 17h-6.5" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      <rect x="22.6" y="5.6" width="4.6" height="4.6" fill="#fff" stroke="#2342f5" strokeWidth="1.4" />
    </svg>
  );
}
