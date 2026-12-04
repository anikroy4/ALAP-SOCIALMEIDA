import { Check, MessageCircle, UserMinus, UserPlus, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import Avatar from '../components/common/Avatar';
import api from '../services/api';
import { startConversation } from '../store/slices/chatSlice';
import {
  acceptFriendRequest,
  cancelFriendRequest,
  declineFriendRequest,
  fetchFriendsOverview,
  sendFriendRequest,
  unfriendUser,
} from '../store/slices/friendsSlice';
import { addToast } from '../store/slices/uiSlice';

export default function FriendsPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { friends, receivedRequests, sentRequests, suggestions, loading } = useSelector(
    (state) => state.friends
  );
  const [tab, setTab] = useState('all');
  const [discoverQuery, setDiscoverQuery] = useState('');
  const [discoverList, setDiscoverList] = useState([]);
  const [discoverPage, setDiscoverPage] = useState(1);
  const [discoverHasMore, setDiscoverHasMore] = useState(false);
  const [loadingDiscover, setLoadingDiscover] = useState(false);

  useEffect(() => {
    dispatch(fetchFriendsOverview());
  }, [dispatch]);

  useEffect(() => {
    if (tab !== 'suggestions') return undefined;
    const timer = setTimeout(() => {
      setLoadingDiscover(true);
      api
        .get('/users/discover', { params: { q: discoverQuery, page: 1, limit: 12 } })
        .then((res) => {
          setDiscoverList(res.data.people || []);
          setDiscoverPage(1);
          setDiscoverHasMore(Boolean(res.data.hasMore));
        })
        .catch(() => {})
        .finally(() => setLoadingDiscover(false));
    }, 200);
    return () => clearTimeout(timer);
  }, [tab, discoverQuery]);

  const loadMoreDiscover = async () => {
    const next = discoverPage + 1;
    setLoadingDiscover(true);
    try {
      const { data } = await api.get('/users/discover', {
        params: { q: discoverQuery, page: next, limit: 12 },
      });
      setDiscoverList((prev) => {
        const ids = new Set(prev.map((u) => u._id));
        return [...prev, ...(data.people || []).filter((u) => !ids.has(u._id))];
      });
      setDiscoverPage(next);
      setDiscoverHasMore(Boolean(data.hasMore));
    } finally {
      setLoadingDiscover(false);
    }
  };

  const tabs = [
    { id: 'all', label: `All friends (${friends.length})` },
    { id: 'requests', label: `Requests (${receivedRequests.length})` },
    { id: 'suggestions', label: `Discover (${suggestions.length})` },
    { id: 'sent', label: `Sent (${sentRequests.length})` },
  ];

  const renderPersonCard = (person, actions) => (
    <div
      key={person._id}
      className="flex flex-col justify-between gap-4 rounded-2xl border border-line bg-card p-4"
    >
      <Link to={`/profile/${person.username}`} className="flex items-center gap-3">
        <Avatar user={person} size="md" />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-ink hover:underline">{person.name}</p>
          <p className="truncate text-xs text-muted">
            {person.mutualFriendsCount > 0
              ? `${person.mutualFriendsCount} mutual friend${person.mutualFriendsCount > 1 ? 's' : ''}`
              : person.location || `@${person.username}`}
          </p>
        </div>
      </Link>
      {person.bio && <p className="line-clamp-2 text-xs text-secondary">{person.bio}</p>}
      <div className="flex gap-2">{actions}</div>
    </div>
  );

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">Friends</h1>
          <p className="text-xs text-muted">Manage your connections and discover people on Alap.</p>
        </div>
      </div>

      <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              tab === t.id
                ? 'bg-ink text-card'
                : 'border border-line bg-card text-secondary hover:bg-subtle hover:text-ink'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'suggestions' && (
        <input
          type="search"
          value={discoverQuery}
          onChange={(e) => setDiscoverQuery(e.target.value)}
          placeholder="Search people across Alap by name, @username, or city…"
          className="w-full rounded-full border border-line bg-card px-4 py-2 text-xs text-ink placeholder:text-muted focus:border-accent focus:outline-none"
        />
      )}

      {loading && friends.length === 0 && suggestions.length === 0 ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-36 animate-pulse rounded-2xl border border-line bg-card" />
          ))}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {tab === 'all' &&
            (friends.length === 0 ? (
              <p className="col-span-full rounded-2xl border border-line bg-card p-8 text-center text-sm text-muted">
                You haven&apos;t added friends yet. Check the Discover tab!
              </p>
            ) : (
              friends.map((p) =>
                renderPersonCard(
                  p,
                  <>
                    <button
                      type="button"
                      onClick={async () => {
                        await dispatch(startConversation(p._id));
                        navigate('/messages');
                      }}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-ink px-3 py-2 text-xs font-semibold text-card hover:opacity-90"
                    >
                      <MessageCircle className="h-3.5 w-3.5" /> Message
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await dispatch(unfriendUser(p._id));
                        dispatch(addToast(`Removed ${p.name} from friends`));
                      }}
                      className="inline-flex items-center justify-center gap-1 rounded-xl border border-line bg-subtle px-3 py-2 text-xs font-medium text-secondary hover:bg-danger-soft hover:text-danger"
                    >
                      <UserMinus className="h-3.5 w-3.5" />
                    </button>
                  </>
                )
              )
            ))}

          {tab === 'requests' &&
            (receivedRequests.length === 0 ? (
              <p className="col-span-full rounded-2xl border border-line bg-card p-8 text-center text-sm text-muted">
                No incoming friend requests.
              </p>
            ) : (
              receivedRequests.map((p) =>
                renderPersonCard(
                  p,
                  <>
                    <button
                      type="button"
                      onClick={async () => {
                        await dispatch(acceptFriendRequest(p._id));
                        dispatch(addToast(`You and ${p.name} are now friends`, 'success'));
                      }}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-accent px-3 py-2 text-xs font-semibold text-accent-ink hover:bg-accent-hover"
                    >
                      <Check className="h-3.5 w-3.5" /> Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => dispatch(declineFriendRequest(p._id))}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-line bg-subtle px-3 py-2 text-xs font-medium text-secondary hover:bg-hover"
                    >
                      <X className="h-3.5 w-3.5" /> Decline
                    </button>
                  </>
                )
              )
            ))}

          {tab === 'suggestions' &&
            ((discoverQuery ? discoverList : discoverList.length ? discoverList : suggestions)
              .length === 0 ? (
              <p className="col-span-full rounded-2xl border border-line bg-card p-8 text-center text-sm text-muted">
                {discoverQuery
                  ? `No people matched "${discoverQuery}".`
                  : 'You are already connected with everyone here!'}
              </p>
            ) : (
              <>
                {(discoverQuery ? discoverList : discoverList.length ? discoverList : suggestions).map(
                  (p) =>
                    renderPersonCard(
                      p,
                      <button
                        type="button"
                        onClick={async () => {
                          await dispatch(sendFriendRequest(p._id));
                          setDiscoverList((prev) => prev.filter((u) => u._id !== p._id));
                          dispatch(addToast(`Friend request sent to ${p.name}`, 'success'));
                        }}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-accent px-3 py-2 text-xs font-semibold text-accent-ink hover:bg-accent-hover"
                      >
                        <UserPlus className="h-3.5 w-3.5" /> Add friend
                      </button>
                    )
                )}
                {discoverHasMore && (
                  <button
                    type="button"
                    disabled={loadingDiscover}
                    onClick={loadMoreDiscover}
                    className="col-span-full rounded-2xl border border-line bg-card py-3 text-xs font-semibold text-secondary hover:bg-subtle disabled:opacity-50"
                  >
                    {loadingDiscover ? 'Loading more people…' : 'Load more people'}
                  </button>
                )}
              </>
            ))}

          {tab === 'sent' &&
            (sentRequests.length === 0 ? (
              <p className="col-span-full rounded-2xl border border-line bg-card p-8 text-center text-sm text-muted">
                No pending sent requests.
              </p>
            ) : (
              sentRequests.map((p) =>
                renderPersonCard(
                  p,
                  <button
                    type="button"
                    onClick={() => dispatch(cancelFriendRequest(p._id))}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-line bg-subtle px-3 py-2 text-xs font-semibold text-secondary hover:bg-hover"
                  >
                    <X className="h-3.5 w-3.5" /> Cancel request
                  </button>
                )
              )
            ))}
        </div>
      )}
    </div>
  );
}
