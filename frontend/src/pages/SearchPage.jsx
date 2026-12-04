import { Search as SearchIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Avatar from '../components/common/Avatar';
import PostCard from '../components/feed/PostCard';
import api from '../services/api';
import { resolveMediaUrl } from '../utils/format';

export default function SearchPage() {
  const [searchParams] = useSearchParams();
  const q = searchParams.get('q') || '';

  const [results, setResults] = useState({ users: [], posts: [], groups: [], listings: [] });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!q.trim()) return;
    setLoading(true);
    api
      .get('/search', { params: { q } })
      .then((res) => setResults(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [q]);

  const total =
    results.users.length +
    results.posts.length +
    results.groups.length +
    results.listings.length;

  return (
    <div className="mx-auto max-w-[680px] space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
          Search results
        </h1>
        <p className="text-xs text-muted">
          {q ? `Showing ${total} result(s) for "${q}"` : 'Enter a query in the top search bar.'}
        </p>
      </div>

      {loading ? (
        <div className="h-44 animate-pulse rounded-2xl border border-line bg-card" />
      ) : total === 0 ? (
        <div className="rounded-2xl border border-line bg-card p-10 text-center">
          <SearchIcon className="mx-auto h-7 w-7 text-muted" />
          <p className="mt-2 text-sm font-semibold text-ink">No matching results</p>
        </div>
      ) : (
        <>
          {results.users.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="text-xs font-semibold tracking-wider text-muted uppercase">People</h2>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {results.users.map((u) => (
                  <Link
                    key={u._id}
                    to={`/profile/${u.username}`}
                    className="flex items-center gap-3 rounded-2xl border border-line bg-card p-3.5 hover:bg-subtle"
                  >
                    <Avatar user={u} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{u.name}</p>
                      <p className="truncate text-xs text-muted">{u.location || `@${u.username}`}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {results.groups.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="text-xs font-semibold tracking-wider text-muted uppercase">Circles</h2>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {results.groups.map((g) => (
                  <Link
                    key={g._id}
                    to={`/groups/${g.slug}`}
                    className="rounded-2xl border border-line bg-card p-4 hover:bg-subtle"
                  >
                    <p className="font-display text-sm font-bold text-ink">{g.name}</p>
                    <p className="mt-1 line-clamp-2 text-xs text-secondary">{g.description}</p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {results.listings.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="text-xs font-semibold tracking-wider text-muted uppercase">
                Marketplace
              </h2>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {results.listings.map((item) => (
                  <Link
                    key={item._id}
                    to="/marketplace"
                    className="flex items-center gap-3 rounded-2xl border border-line bg-card p-3 hover:bg-subtle"
                  >
                    {item.images?.[0] && (
                      <img
                        src={resolveMediaUrl(item.images[0])}
                        alt={item.title}
                        className="h-14 w-14 rounded-xl object-cover"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{item.title}</p>
                      <p className="text-xs font-bold text-accent">${item.price}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {results.posts.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-semibold tracking-wider text-muted uppercase">Posts</h2>
              {results.posts.map((post) => (
                <PostCard key={post._id} post={post} />
              ))}
            </section>
          )}
        </>
      )}
    </div>
  );
}
