import { DRAWINGS, type DrawingName } from "@/lib/drawings";

export default function PlaceDrawing({ name, className = "" }: { name: DrawingName; className?: string }) {
  const { viewBox, strokeWidth, d } = DRAWINGS[name];
  return (
    <svg
      viewBox={viewBox}
      className={`block h-auto ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}
