export default function Logo({ className = "h-11 w-auto", subtitle = true }: { className?: string; subtitle?: boolean }) {
  return (
    <svg viewBox={subtitle ? "0 0 210 66" : "0 0 210 52"} className={className} role="img" aria-label="IRB Infrastructure Developers Ltd.">
      <polygon points="2,48 22,4 38,4 18,48" fill="#FF8A24" />
      <text x="40" y="48" fontFamily="var(--font-display)" fontWeight="800" fontSize="58" fill="#fff" letterSpacing="-2">IRB</text>
      {subtitle && <text x="42" y="62" fontFamily="var(--font-heading)" fontWeight="700" fontSize="7.6" fill="#fff" letterSpacing=".35">INFRASTRUCTURE DEVELOPERS LTD.</text>}
    </svg>
  );
}
