import { ArrowLeft, Globe2, Lock, Users } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useParams } from 'react-router-dom';
import Avatar from '../components/common/Avatar';
import PostCard from '../components/feed/PostCard';
import PostComposer from '../components/feed/PostComposer';
import useLivePostList from '../hooks/useLivePostList';
import api from '../services/api';
import { toggleGroupMembership } from '../store/slices/groupsSlice';
import { addToast } from '../store/slices/uiSlice';
import { resolveMediaUrl } from '../utils/format';

export default function GroupDetailPage() {
  const { slug } = useParams();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);

  const [group, setGroup] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadGroup = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/groups/${slug}`);
      setGroup(data.group);
      setPosts(data.posts || []);
    } catch {
      setGroup(null);
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadGroup();
  }, [loadGroup]);

  useLivePostList(setPosts, {
    acceptNew: (post) => (post.group?._id || post.group) === group?._id,
  });

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <div className="h-56 animate-pulse rounded-3xl border border-line bg-card" />
      </div>
    );
  }

  if (!group) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-line bg-card p-10 text-center">
        <p className="font-display text-lg font-bold text-ink">Circle not found</p>
        <Link to="/groups" className="mt-2 inline-block text-xs font-medium text-accent">
          ← Back to Circles
        </Link>
      </div>
    );
  }

  const isMember = group.members?.some((m) => String(m._id || m) === String(user?._id));

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <Link
        to="/groups"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> All circles
      </Link>

      {/* Group Hero */}
      <section className="overflow-hidden rounded-3xl border border-line bg-card shadow-xs">
        <div
          className="h-48 bg-subtle sm:h-56"
          style={
            group.coverPhoto
              ? {
                  backgroundImage: `url("${resolveMediaUrl(group.coverPhoto)}")`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }
              : undefined
          }
        />
        <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs text-muted">
              <span className="rounded-full bg-subtle px-2.5 py-0.5 font-medium text-secondary">
                {group.category}
              </span>
              <span className="inline-flex items-center gap-1">
                {group.privacy === 'private' ? (
                  <Lock className="h-3.5 w-3.5" />
                ) : (
                  <Globe2 className="h-3.5 w-3.5" />
                )}
                {group.privacy} circle
              </span>
              <span className="inline-flex items-center gap-1">
                <Users className="h-3.5 w-3.5" /> {group.members?.length || 0} members
              </span>
            </div>
            <h1 className="mt-2 font-display text-2xl font-extrabold text-ink">{group.name}</h1>
            <p className="mt-1 max-w-2xl text-sm text-secondary">{group.description}</p>
          </div>

          <button
            type="button"
            onClick={async () => {
              const res = await dispatch(toggleGroupMembership(group._id));
              if (toggleGroupMembership.fulfilled.match(res)) {
                setGroup(res.payload);
                dispatch(addToast(isMember ? 'Left circle' : `Joined ${group.name}`, 'success'));
              }
            }}
            className={`shrink-0 rounded-xl px-5 py-2.5 text-xs font-semibold transition ${
              isMember
                ? 'border border-line bg-subtle text-ink hover:bg-danger-soft hover:text-danger'
                : 'bg-accent text-accent-ink hover:bg-accent-hover'
            }`}
          >
            {isMember ? 'Leave circle' : 'Join circle'}
          </button>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[1fr_270px]">
        <div className="space-y-4">
          {isMember && (
            <PostComposer
              groupId={group._id}
              placeholder={`Share something with ${group.name}...`}
              onCreated={(created) => setPosts((prev) => [created, ...prev])}
            />
          )}

          {posts.length === 0 ? (
            <div className="rounded-2xl border border-line bg-card p-8 text-center text-sm text-muted">
              No discussions in this circle yet. Start the first thread!
            </div>
          ) : (
            posts.map((post) => (
              <PostCard
                key={post._id}
                post={post}
                onPostUpdated={(u) =>
                  setPosts((prev) => prev.map((p) => (p._id === u._id ? u : p)))
                }
                onPostDeleted={(pid) => setPosts((prev) => prev.filter((p) => p._id !== pid))}
              />
            ))
          )}
        </div>

        {/* Members List */}
        <aside className="h-fit space-y-3 rounded-2xl border border-line bg-card p-4">
          <h2 className="text-xs font-semibold tracking-wider text-muted uppercase">
            Members ({group.members?.length || 0})
          </h2>
          <ul className="space-y-2">
            {(group.members || []).map((m) => (
              <li key={m._id}>
                <Link
                  to={`/profile/${m.username}`}
                  className="flex items-center gap-2.5 rounded-xl p-1.5 transition hover:bg-subtle"
                >
                  <Avatar user={m} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-ink">{m.name}</p>
                    <p className="truncate text-[11px] text-muted">@{m.username}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
}
