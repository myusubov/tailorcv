/** Renders the oversized TailorCV wordmark that spans the page and is cut off by the line under it. */
export function LegalWordmark() {
  return (
    <div className="border-landing-ink border-b px-5 pt-5 sm:px-8 sm:pt-6">
      {/* Decorative: the page links and the footer logo already lead home. */}
      <svg
        viewBox="0 0 400 68"
        aria-hidden="true"
        className="fill-landing-action block w-full"
      >
        {/* textLength keeps the word at full width while the web font loads; x offsets the T's built-in side gap. */}
        <text
          x="-2.3"
          y="74"
          textLength="402.3"
          lengthAdjust="spacingAndGlyphs"
          fontSize="100"
          fontWeight="800"
          letterSpacing="-4"
        >
          TailorCV
        </text>
      </svg>
    </div>
  );
}
