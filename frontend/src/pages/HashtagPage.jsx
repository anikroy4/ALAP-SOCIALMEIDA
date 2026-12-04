import { ArrowLeft, Hash } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import PostCard from '../components/feed/PostCard';
import PostComposer from '../components/feed/PostComposer';
import useLivePostList from '../hooks/useLivePostList';
import api from '../services/api';

export default function HashtagPage() {
  const { tag } = useParams();
  const normalized = (tag || '').replace(/^#/, '').toLowerCase();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!normalized) return;
    setLoading(true);
    api
      .get(`/posts/hashtag/${encodeURIComponent(normalized)}`)
      .then((res) => setPosts(res.data.posts || []))
      .catch(() => setPosts([]))
      .finally(() => setLoading(false));
  }, [normalized]);

  useLivePostList(setPosts, {
    acceptNew: (post) => post.hashtags?.includes(normalized),
  });

  return (
    <div className="mx-auto max-w-[640px] space-y-4">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to feed
      </Link>

      <div className="flex items-center gap-3 rounded-2xl border border-line bg-card p-5">
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-accent-soft text-accent">
          <Hash className="h-5 w-5" />
        </span>
        <div>
          <h1 className="font-display text-xl font-extrabold text-ink">#{normalized}</h1>
          <p className="text-xs text-muted">
            {posts.length} {posts.length === 1 ? 'post' : 'posts'} tagged with #{normalized}
          </p>
        </div>
      </div>

      <PostComposer
        placeholder={`Share a post with #${normalized}…`}
        onCreated={(created) => {
          if (created.hashtags?.includes(normalized)) {
            setPosts((prev) => [created, ...prev]);
          }
        }}
      />

      {loading ? (
        <div className="h-48 animate-pulse rounded-2xl border border-line bg-card" />
      ) : posts.length === 0 ? (
        <div className="rounded-2xl border border-line bg-card p-10 text-center text-sm text-muted">
          No posts tagged with #{normalized} yet.
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <PostCard
              key={post._id}
              post={post}
              onPostUpdated={(u) => setPosts((prev) => prev.map((p) => (p._id === u._id ? u : p)))}
              onPostDeleted={(pid) => setPosts((prev) => prev.filter((p) => p._id !== pid))}
            />
          ))}
        </div>
      )}
    </div>
  );
}
