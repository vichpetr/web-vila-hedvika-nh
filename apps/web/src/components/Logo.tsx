/** The logo in the brand colour of the current scheme: same drawing as public/logo.svg with
    thicker lines, so the house stays readable at navbar size. */
export default function Logo({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 180 68" role="img" aria-label="Vila Hedvika" className={`block w-auto text-brand ${className}`}>
      <use href="/logo-mono.svg#logo" />
    </svg>
  );
}
