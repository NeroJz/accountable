/** A deal's probability as a small ring in its stage colour. */
export function ProbabilityRing({ probability, color }: { probability: number; color: string }) {
  const radius = 14
  const circumference = 2 * Math.PI * radius
  return (
    <svg
      className="ring"
      width="34"
      height="34"
      viewBox="0 0 34 34"
      role="img"
      aria-label={`${probability}% probability`}
    >
      <circle cx="17" cy="17" r={radius} fill="none" stroke="var(--ring-track)" strokeWidth="3" />
      <circle
        cx="17"
        cy="17"
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray={`${(probability / 100) * circumference} ${circumference}`}
        transform="rotate(-90 17 17)"
      />
      <text x="17" y="20.5" textAnchor="middle" className="ring-text">
        {probability}
      </text>
    </svg>
  )
}
