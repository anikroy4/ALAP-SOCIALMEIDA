import { ArrowUp, Hash } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import PostCard from '../components/feed/PostCard';
import PostComposer from '../components/feed/PostComposer';
import StoriesBar from '../components/feed/StoriesBar';
import { fetchFeed, flushPendingPosts, setFeedFilter } from '../store/slices/postsSlice';
import { fetchStories } from '../store/slices/storiesSlice';

const FILTERS = [
  { id: 'all', label: 'For you' },
  { id: 'following', label: 'Following' },
  { id: 'friends', label: 'Friends' },
  { id: 'media', label: 'Photos & Video' },
];

export default function FeedPage() {
  const dispatch = useDispatch();
  const { items, pendingNew, filter, nextCursor, hasMore, loading, loadingMore } = useSelector(
    (state) => state.posts
  );
  const trending = useSelector((state) => state.discover.trending);
  const sentinelRef = useRef(null);

  useEffect(() => {
    dispatch(fetchStories());
  }, [dispatch]);

  useEffect(() => {
    dispatch(fetchFeed({ filter }));
  }, [dispatch, filter]);

  // Infinite scroll via IntersectionObserver
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore || loadingMore || loading || !nextCursor) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          dispatch(fetchFeed({ filter, cursor: nextCursor }));
        }
      },
      { rootMargin: '320px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [dispatch, filter, nextCursor, hasMore, loadingMore, loading]);

  return (
    <div className="mx-auto max-w-[640px] space-y-4">
      <StoriesBar />

      {/* Mobile / tablet compact trending hashtags bar */}
      {trending.length > 0 && (
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto xl:hidden">
          {trending.slice(0, 6).map((t) => (
            <Link
              key={t.tag}
              to={`/hashtag/${encodeURIComponent(t.tag)}`}
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-line bg-card px-3 py-1 text-xs font-medium text-secondary transition hover:border-accent hover:text-accent"
            >
              <Hash className="h-3 w-3 text-accent" />
              {t.tag}
            </Link>
          ))}
        </div>
      )}

      <PostComposer />

      {/* Minimal Filter Pills */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => dispatch(setFeedFilter(f.id))}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                filter === f.id
                  ? 'bg-ink text-card'
                  : 'border border-line bg-card text-secondary hover:bg-subtle hover:text-ink'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {pendingNew.length > 0 && (
          <button
            type="button"
            onClick={() => dispatch(flushPendingPosts())}
            className="animate-fade-up inline-flex items-center gap-1.5 rounded-full bg-accent px-3.5 py-1.5 text-xs font-semibold text-accent-ink shadow-xs transition hover:bg-accent-hover"
          >
            <ArrowUp className="h-3.5 w-3.5" />
            {pendingNew.length} new {pendingNew.length === 1 ? 'post' : 'posts'}
          </button>
        )}
      </div>

      {/* Posts Stream */}
      {loading && items.length === 0 ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-56 animate-pulse rounded-2xl border border-line bg-card p-4"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-line bg-card p-10 text-center">
          <p className="font-display text-base font-bold text-ink">Nothing in this view yet</p>
          <p className="mt-1 text-sm text-muted">
            Share the first post above or connect with more people in Friends.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((post) => (
            <PostCard key={post._id} post={post} />
          ))}

          <div ref={sentinelRef} className="h-4" />

          {loadingMore && (
            <div className="h-32 animate-pulse rounded-2xl border border-line bg-card" />
          )}

          {!hasMore && items.length > 0 && (
            <p className="py-4 text-center text-xs text-muted">You&apos;re all caught up.</p>
          )}
        </div>
      )}
    </div>
  );
}
