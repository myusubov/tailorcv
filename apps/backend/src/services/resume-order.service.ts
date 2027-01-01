/** Checks a new order of a resume section before it is saved. */
import { ErrorCode } from 'shared';
import { AppError } from '../utils/AppError';

type CheckOrderInput = {
  ids: string[];
  rows: { id: string }[];
  message: string;
};

/**
 * Returns `ids` without repeats. Throws a 409 with `message` unless they are
 * exactly the ids of `rows`.
 */
export function checkOrder({ ids, rows, message }: CheckOrderInput) {
  const uniqueIds = new Set(ids);

  // Equal sizes with every row listed means `ids` holds no unknown id either.
  if (
    uniqueIds.size !== rows.length ||
    !rows.every(({ id }) => uniqueIds.has(id))
  ) {
    throw new AppError(message, ErrorCode.BAD_REQUEST, 409);
  }

  return [...uniqueIds];
}
