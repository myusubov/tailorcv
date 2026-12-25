/** Draws a wire hanger whose hook goes over the rail. */
export function Hanger() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 320 118"
      className="mx-auto block w-72"
      fill="none"
      stroke="#5f5059"
      strokeWidth={5}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M146 20C142 6 152 2 160 2C172 2 178 12 174 22C171 31 160 33 160 46V54" />
      <path d="M160 54L22 116H298L160 54Z" />
    </svg>
  );
}
