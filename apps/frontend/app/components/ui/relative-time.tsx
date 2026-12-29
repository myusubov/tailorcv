import { formatDistanceToNow } from 'date-fns';
import TimeAgo, { type Formatter } from 'react-timeago';

// The library's types omit `suppressHydrationWarning`, which the server and the
// browser need as they can round differently. Its default tooltip is a raw date.
const TIME_PROPS = { suppressHydrationWarning: true, title: '' };

const formatAgo: Formatter = (_value, _unit, _suffix, epochMilliseconds) =>
  formatDistanceToNow(epochMilliseconds, { addSuffix: true });

/** Shows how long ago `date` was, such as "1 minute ago", updated every minute. */
export function RelativeTime({ date }: { date: string }) {
  return (
    <TimeAgo
      {...TIME_PROPS}
      date={date}
      formatter={formatAgo}
      minPeriod={60}
      maxPeriod={60}
    />
  );
}
