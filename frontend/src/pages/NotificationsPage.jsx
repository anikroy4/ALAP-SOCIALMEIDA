import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import Avatar from '../components/common/Avatar';
import TimeAgo from '../components/common/TimeAgo';
import {
  deleteNotification,
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../store/slices/notificationsSlice';
import { describeNotification } from '../utils/format';

export default function NotificationsPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items, unreadCount } = useSelector((state) => state.notifications);

  useEffect(() => {
    dispatch(fetchNotifications());
  }, [dispatch]);

  const handleClick = (n) => {
    if (!n.read) dispatch(markNotificationRead(n._id));
    if (n.type === 'friend_request') navigate('/friends');
    else if (n.type === 'event_rsvp' || n.event) navigate('/events');
    else if (n.group?.slug) navigate(`/groups/${n.group.slug}`);
    else if (n.actor?.username) navigate(`/profile/${n.actor.username}`);
    else navigate('/');
  };

  return (
    <div className="mx-auto max-w-[640px] space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
            Notifications
          </h1>
          <p className="text-xs text-muted">
            {unreadCount > 0 ? `${unreadCount} unread updates` : 'You are all caught up'}
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={() => dispatch(markAllNotificationsRead())}
            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-card px-3.5 py-2 text-xs font-semibold text-ink hover:bg-subtle"
          >
            <CheckCheck className="h-3.5 w-3.5 text-accent" /> Mark all read
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-line bg-card p-10 text-center">
          <Bell className="mx-auto h-8 w-8 text-muted" />
          <p className="mt-3 font-display text-base font-bold text-ink">Quiet for now</p>
          <p className="mt-1 text-xs text-muted">
            Friend requests, reactions, comments, and replies will appear here in real time.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card">
          {items.map((n) => (
            <li
              key={n._id}
              className={`flex items-center justify-between gap-3 px-4 py-3.5 transition ${
                n.read ? 'bg-card' : 'bg-accent-soft/55'
              }`}
            >
              <button
                type="button"
                onClick={() => handleClick(n)}
                className="flex min-w-0 flex-1 items-start gap-3 text-left"
              >
                <Avatar user={n.actor} size="sm" />
                <div className="min-w-0 flex-1 text-sm">
                  <p className="leading-snug text-secondary">
                    <span className="font-semibold text-ink">{n.actor?.name}</span>{' '}
                    {describeNotification(n)}
                  </p>
                  <TimeAgo date={n.createdAt} className="mt-0.5 block text-[11px] text-muted" />
                </div>
                {!n.read && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-accent" />}
              </button>

              <button
                type="button"
                onClick={() => dispatch(deleteNotification(n._id))}
                aria-label="Remove notification"
                className="rounded-full p-1.5 text-muted hover:bg-subtle hover:text-danger"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
