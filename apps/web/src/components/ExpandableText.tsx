'use client';

import { useState } from 'react';

/**
 * Text clamped to a line count with a "show more" toggle.
 *
 * Whether the text is "long" is decided deterministically by character count
 * (`charThreshold`), not by measuring the DOM — DOM measurement is unreliable for
 * async-loaded reviews and under SSR. Visual clamp is -webkit-line-clamp; the button
 * appears only above the threshold. Labels are passed in so the component stays
 * i18n-agnostic.
 */
export default function ExpandableText({
  text,
  className,
  clampLines = 8,
  charThreshold = 280,
  buttonClassName,
  moreLabel,
  lessLabel,
}: {
  text: string;
  className?: string;
  clampLines?: number;
  charThreshold?: number;
  buttonClassName?: string;
  moreLabel: string;
  lessLabel: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const collapsible = text.length > charThreshold;
  const clamped = collapsible && !expanded;

  return (
    <div>
      <p
        className={className}
        style={
          clamped
            ? {
                display: '-webkit-box',
                WebkitLineClamp: clampLines,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }
            : undefined
        }
      >
        {text}
      </p>
      {collapsible && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className={`mt-3 font-semibold uppercase tracking-widest transition-colors ${buttonClassName ?? ''}`}
        >
          {expanded ? lessLabel : moreLabel}
        </button>
      )}
    </div>
  );
}
