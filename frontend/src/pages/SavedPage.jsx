import { Bookmark } from 'lucide-react';
import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import PostCard from '../components/feed/PostCard';
import { fetchFeed } from '../store/slices/postsSlice';

export default function SavedPage() {
  const dispatch = useDispatch();
  const { items, loading } = useSelector((state) => state.posts);

  useEffect(() => {
    dispatch(fetchFeed({ filter: 'saved', page: 1 }));
  }, [dispatch]);

  return (
    <div className="mx-auto max-w-[640px] space-y-4">
      <div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">Saved</h1>
        <p className="text-xs text-muted">Posts you bookmarked for later reading.</p>
      </div>

      {loading && items.length === 0 ? (
        <div className="h-48 animate-pulse rounded-2xl border border-line bg-card" />
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-line bg-card p-10 text-center">
          <Bookmark className="mx-auto h-8 w-8 text-muted" />
          <p className="mt-3 font-display text-base font-bold text-ink">No saved posts yet</p>
          <p className="mt-1 text-xs text-muted">
            Click the menu on any post and choose Save post to keep it here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((post) => (
            <PostCard key={post._id} post={post} />
          ))}
        </div>
      )}
    </div>
  );
}
