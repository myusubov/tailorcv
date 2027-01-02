/** Date rules shared by the dated sections of a resume. */
import { ErrorCode } from 'shared';
import { AppError } from '../utils/AppError';
import type { CheckDatesInput } from '../types/resume';

// A month begins first at UTC+14, so nobody's current month counts as future.
const isFutureMonth = (month: Date) =>
  month.getTime() > Date.now() + 14 * 60 * 60 * 1000;

/**
 * Returns the sent months as dates, ready to save. Throws a 400 when the entry
 * would end up with a future start, an end before it or, unless `allowsAnyEnd`,
 * a future end or an end without a start.
 */
export function checkDates({
  startDate,
  endDate,
  stored,
  allowsAnyEnd = false,
  orderMessage = 'The end date cannot be before the start date',
}: CheckDatesInput) {
  const sentStartDate = startDate && new Date(startDate);
  const sentEndDate = endDate && new Date(endDate);

  // Not `??`: a `null` clears the date, so only a left-out one is kept.
  const nextStartDate =
    sentStartDate === undefined ? stored.startDate : sentStartDate;
  const nextEndDate = sentEndDate === undefined ? stored.endDate : sentEndDate;

  if (
    (nextStartDate && isFutureMonth(nextStartDate)) ||
    (!allowsAnyEnd && nextEndDate && isFutureMonth(nextEndDate))
  ) {
    throw new AppError(
      'A date cannot be in the future',
      ErrorCode.BAD_REQUEST,
      400,
    );
  }

  if (!allowsAnyEnd && nextEndDate && !nextStartDate) {
    throw new AppError(
      'An end date needs a start date',
      ErrorCode.BAD_REQUEST,
      400,
    );
  }

  // Both must exist: `<` reads a `null` date as 0.
  if (nextStartDate && nextEndDate && nextEndDate < nextStartDate) {
    throw new AppError(orderMessage, ErrorCode.BAD_REQUEST, 400);
  }

  return { startDate: sentStartDate, endDate: sentEndDate };
}
