import {
  CalendarDays,
  Check,
  Gift,
  Hash,
  MessageCircle,
  ShieldAlert,
  TrendingUp,
  UserPlus,
  X,
} from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { startConversation } from '../../store/slices/chatSlice';
import {
  acceptFriendRequest,
  declineFriendRequest,
  sendFriendRequest,
} from '../../store/slices/friendsSlice';
import { addToast } from '../../store/slices/uiSlice';
import { formatEventDate } from '../../utils/format';
import Avatar from '../common/Avatar';

function Card({ title, action, children }) {
  return (
    <section className="rounded-2xl border border-line bg-card p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-xs font-semibold tracking-wider text-muted uppercase">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export default function RightSidebar() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);
  const { friends, receivedRequests, suggestions } = useSelector((state) => state.friends);
  const onlineUsers = useSelector((state) => state.chat.onlineUsers);
  const { trending, birthdays, upcomingEvents } = useSelector((state) => state.discover);

  const openChat = async (friendId) => {
    await dispatch(startConversation(friendId));
    navigate('/messages');
  };

  const sortedFriends = [...friends].sort(
    (a, b) => Number(onlineUsers.includes(b._id)) - Number(onlineUsers.includes(a._id))
  );
  const soonBirthdays = birthdays.upcoming.filter((b) => b.daysAway <= 7);

  return (
    <aside
      aria-label="Activity and discovery"
      className="no-scrollbar sticky top-[4.5rem] hidden h-[calc(100dvh-5.5rem)] w-72 shrink-0 flex-col gap-4 overflow-y-auto pb-8 xl:flex"
    >
      {user && !user.isVerified && (
        <div className="rounded-2xl border border-warning/30 bg-warning-soft p-4">
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
            <div className="space-y-1 text-xs">
              <p className="font-semibold text-ink">Verify your email</p>
              <p className="text-secondary">Unlock your verified badge and password recovery.</p>
              <Link to="/verify-email" className="inline-flex font-semibold text-accent hover:underline">
                Verify now →
              </Link>
            </div>
          </div>
        </div>
      )}

      {(birthdays.today.length > 0 || soonBirthdays.length > 0) && (
        <Card title="Birthdays">
          <ul className="space-y-2.5 text-xs">
            {birthdays.today.map((b) => (
              <li key={b.user._id} className="flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-accent-soft text-accent">
                  <Gift className="h-4 w-4" />
                </span>
                <p className="flex-1 text-secondary">
                  <Link to={`/profile/${b.user.username}`} className="font-semibold text-ink hover:underline">
                    {b.user.name}
                  </Link>{' '}
                  turns {b.turning} today
                </p>
                <button
                  type="button"
                  onClick={() => openChat(b.user._id)}
                  className="rounded-lg bg-subtle px-2 py-1 font-semibold text-ink hover:bg-hover"
                >
                  Wish
                </button>
              </li>
            ))}
            {soonBirthdays.map((b) => (
              <li key={b.user._id} className="flex items-center gap-2.5">
                <Avatar user={b.user} size="xs" />
                <p className="flex-1 text-secondary">
                  <span className="font-medium text-ink">{b.user.name.split(' ')[0]}</span> in{' '}
                  {b.daysAway} day{b.daysAway > 1 ? 's' : ''}
                </p>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {receivedRequests.length > 0 && (
        <Card
          title={`Requests · ${receivedRequests.length}`}
          action={
            <Link to="/friends" className="text-xs font-medium text-accent hover:underline">
              See all
            </Link>
          }
        >
          <ul className="space-y-3">
            {receivedRequests.slice(0, 2).map((person) => (
              <li key={person._id} className="space-y-2">
                <Link to={`/profile/${person.username}`} className="flex items-center gap-2.5">
                  <Avatar user={person} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">{person.name}</p>
                    <p className="truncate text-xs text-muted">
                      {person.mutualFriendsCount > 0 ? `${person.mutualFriendsCount} mutual` : `@${person.username}`}
                    </p>
                  </div>
                </Link>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await dispatch(acceptFriendRequest(person._id));
                      dispatch(addToast(`You and ${person.name} are now friends`, 'success'));
                    }}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-accent py-1.5 text-xs font-semibold text-accent-ink hover:bg-accent-hover"
                  >
                    <Check className="h-3.5 w-3.5" /> Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => dispatch(declineFriendRequest(person._id))}
                    aria-label={`Decline ${person.name}`}
                    className="inline-flex items-center justify-center rounded-xl border border-line bg-subtle px-3 py-1.5 text-secondary hover:bg-hover"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {trending.length > 0 && (
        <Card title="Trending" action={<TrendingUp className="h-3.5 w-3.5 text-muted" />}>
          <ul className="space-y-0.5">
            {trending.slice(0, 6).map((t, idx) => (
              <li key={t.tag}>
                <Link
                  to={`/hashtag/${encodeURIComponent(t.tag)}`}
                  className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 transition hover:bg-subtle"
                >
                  <span className="w-4 text-xs font-semibold text-muted">{idx + 1}</span>
                  <Hash className="h-3.5 w-3.5 text-accent" />
                  <span className="flex-1 truncate text-sm font-medium text-ink">{t.tag}</span>
                  <span className="text-[11px] text-muted">
                    {t.count} post{t.count > 1 ? 's' : ''}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {upcomingEvents.length > 0 && (
        <Card
          title="Upcoming events"
          action={
            <Link to="/events" className="text-xs font-medium text-accent hover:underline">
              All
            </Link>
          }
        >
          <ul className="space-y-2.5">
            {upcomingEvents.map((ev) => {
              const d = new Date(ev.startsAt);
              const isGoing = ev.going?.some((g) => g._id === user?._id);
              return (
                <li key={ev._id}>
                  <Link to="/events" className="flex items-center gap-3 rounded-xl p-1 transition hover:bg-subtle">
                    <span className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl border border-line bg-canvas leading-none">
                      <span className="text-[9px] font-bold tracking-wider text-danger uppercase">
                        {d.toLocaleDateString(undefined, { month: 'short' })}
                      </span>
                      <span className="font-display text-base font-extrabold text-ink">{d.getDate()}</span>
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">{ev.title}</p>
                      <p className="truncate text-[11px] text-muted">
                        {formatEventDate(ev.startsAt)} · {ev.going?.length || 0} going
                        {isGoing ? ' · You' : ''}
                      </p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {suggestions.length > 0 && (
        <Card title="People you may know">
          <ul className="space-y-2.5">
            {suggestions.slice(0, 3).map((person) => (
              <li key={person._id} className="flex items-center gap-2.5">
                <Link to={`/profile/${person.username}`} className="flex min-w-0 flex-1 items-center gap-2.5">
                  <Avatar user={person} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">{person.name}</p>
                    <p className="truncate text-[11px] text-muted">
                      {person.mutualFriendsCount > 0 ? `${person.mutualFriendsCount} mutual friends` : person.location || `@${person.username}`}
                    </p>
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={async () => {
                    await dispatch(sendFriendRequest(person._id));
                    dispatch(addToast(`Request sent to ${person.name}`, 'success'));
                  }}
                  aria-label={`Add ${person.name} as friend`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-accent-soft text-accent transition hover:bg-accent hover:text-accent-ink"
                >
                  <UserPlus className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card
        title={`Contacts · ${onlineUsers.filter((id) => friends.some((f) => f._id === id)).length} online`}
        action={
          <Link to="/messages" className="text-xs font-medium text-accent hover:underline">
            Chats
          </Link>
        }
      >
        {friends.length === 0 ? (
          <Link to="/friends" className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline">
            <UserPlus className="h-3.5 w-3.5" /> Find people to chat with
          </Link>
        ) : (
          <ul className="space-y-0.5">
            {sortedFriends.map((friend) => {
              const isOnline = onlineUsers.includes(friend._id);
              return (
                <li key={friend._id}>
                  <button
                    type="button"
                    onClick={() => openChat(friend._id)}
                    className="group flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left transition hover:bg-subtle"
                  >
                    <Avatar user={friend} size="sm" online={isOnline} />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">{friend.name}</span>
                    <MessageCircle className="h-4 w-4 text-muted opacity-0 transition group-hover:opacity-100" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <p className="flex items-center gap-1.5 px-2 text-[11px] text-muted">
        <CalendarDays className="h-3 w-3" /> Alap · Live updates on
        <span className="h-1.5 w-1.5 rounded-full bg-success" />
      </p>
    </aside>
  );
}
