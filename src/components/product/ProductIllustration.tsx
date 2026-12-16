/** Bottle drawing from the Shop design, used until a real product photo is uploaded. */
export function ProductIllustration({ size = 64 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={(size * 88) / 64}
      viewBox="0 0 64 88"
      aria-hidden="true"
    >
      <rect x="24" y="4" width="16" height="10" rx="2" fill="#1B6B2A" />
      <path
        d="M20 14h24l6 14v52a6 6 0 0 1-6 6H20a6 6 0 0 1-6-6V28z"
        fill="#E0662B"
      />
      <rect x="18" y="42" width="28" height="22" rx="3" fill="#FFFFFF" />
    </svg>
  );
}
