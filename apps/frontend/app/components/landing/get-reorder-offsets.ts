interface ReorderOffsetsInput {
  heights: number[];
  gap: number;
  /** DOM indexes listed in the order they should appear. */
  toOrder: number[];
}

/**
 * Returns, per DOM index, the vertical distance that moves an item of an evenly
 * spaced vertical stack to its slot in `toOrder`. Animating `y` by these values
 * re-orders the stack visually while the DOM and its reading order stay put.
 * Expects `toOrder` to be a permutation of the DOM indexes.
 */
export function getReorderOffsets({
  heights,
  gap,
  toOrder,
}: ReorderOffsetsInput): number[] {
  const domTops = getTops({
    heights,
    gap,
    order: heights.map((_, index) => index),
  });
  const reorderedTops = getTops({ heights, gap, order: toOrder });

  return heights.map((_, index) => reorderedTops[index] - domTops[index]);
}

function getTops({
  heights,
  gap,
  order,
}: {
  heights: number[];
  gap: number;
  order: number[];
}): number[] {
  const tops = new Array<number>(heights.length).fill(0);
  let top = 0;

  for (const index of order) {
    tops[index] = top;
    top += heights[index] + gap;
  }

  return tops;
}
