import { Bell, Lock, MessageSquare, RefreshCw, SquarePlus, UserPlus } from 'lucide-react';
import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import Button from '../components/common/Button.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import PagedList from '../components/common/PagedList.jsx';
import PageHeader from '../components/common/PageHeader.jsx';
import Segmented from '../components/common/Segmented.jsx';
import TimeAgo from '../components/common/TimeAgo.jsx';
import { useAction } from '../hooks/useAction.js';
import { useFetch } from '../hooks/useFetch.js';
import { isOneOf, useListParams } from '../hooks/useListParams.js';
import { useNotifications } from '../hooks/useNotifications.js';
import { listNotifications, markAllRead, markRead } from '../services/notificationService.js';

const ALLOWED = { unread: isOneOf(['true']) };
const OPTIONS = [
  { value: '', label: 'All' },
  { value: 'true', label: 'Unread' },
];

const TYPES = {
  ticket_created: { icon: SquarePlus, tone: 'primary', text: () => 'created a ticket' },
  assigned: { icon: UserPlus, tone: 'info', text: () => 'assigned a ticket to you' },
  reply: { icon: MessageSquare, tone: 'success', text: () => 'replied' },
  internal_note: { icon: Lock, tone: 'warning', text: () => 'added an internal note' },
  status_changed: {
    icon: RefreshCw,
    tone: 'info',
    text: ({ status }) => `changed the status to ${status}`,
  },
};
const UNKNOWN = { icon: Bell, tone: 'neutral', text: () => 'updated a ticket' };

function Notification({ notification, onOpen }) {
  const { type, actor, ticketId, ticketTitle, createdAt, readAt } = notification;
  const { icon: Icon, tone, text } = TYPES[type] ?? UNKNOWN;
  return (
    <li>
      <Link
        to={`/tickets/${ticketId}`}
        className={`notification${readAt ? '' : ' notification--unread'}`}
        onClick={() => onOpen(notification)}
      >
        <span className={`stat-card__icon stat-card__icon--${tone}`}>
          <Icon size={17} aria-hidden="true" />
        </span>
        <span className="notification__text">
          <span>
            <strong>{actor?.name ?? 'Someone'}</strong> {text(notification)}
          </span>
          <span className="muted">{ticketTitle}</span>
        </span>
        <span className="table__note">
          <TimeAgo value={createdAt} />
        </span>
        {!readAt && <span className="notification__dot">Unread</span>}
      </Link>
    </li>
  );
}

export default function Notifications() {
  const { unread, refresh } = useNotifications();
  const list = useListParams(ALLOWED);
  const request = useFetch(
    useCallback(() => listNotifications(list.params), [list.params]),
    { keepPrevious: true },
  );
  const { run, error, isPending } = useAction(async () => {
    await markAllRead();
    refresh();
    request.refetch();
  });

  // Opening the ticket must not wait for this. If it fails, the entry simply stays unread.
  function handleOpen({ _id, readAt }) {
    if (!readAt) markRead(_id).then(refresh, () => {});
  }

  return (
    <>
      <PageHeader title="Notifications" subtitle="Entries are removed after 90 days">
        <Segmented
          label="Show"
          options={OPTIONS}
          value={list.filters.unread ?? ''}
          onChange={(value) => list.setFilter('unread', value)}
        />
        <Button variant="secondary" disabled={unread === 0 || isPending} onClick={() => run()}>
          Mark all as read
        </Button>
      </PageHeader>
      {error && <ErrorMessage message={error.message} />}
      <PagedList
        request={request}
        list={list}
        noun="notifications"
        emptyMessage="You have no notifications yet."
      >
        {(notifications) => (
          <ul className="notification-list">
            {notifications.map((notification) => (
              <Notification
                key={notification._id}
                notification={notification}
                onOpen={handleOpen}
              />
            ))}
          </ul>
        )}
      </PagedList>
    </>
  );
}
