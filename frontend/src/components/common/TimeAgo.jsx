import { formatDateTime, formatTimeAgo } from '../../utils/format.js';

export default function TimeAgo({ value }) {
  return (
    <time dateTime={value} title={formatDateTime(value)}>
      {formatTimeAgo(value)}
    </time>
  );
}
