import { Globe2, ImagePlus, Lock, Plus, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import ModalDialog from '../components/common/ModalDialog';
import api from '../services/api';
import { createGroup, fetchGroups, toggleGroupMembership } from '../store/slices/groupsSlice';
import { addToast } from '../store/slices/uiSlice';
import { resolveMediaUrl } from '../utils/format';

const DEFAULT_CATEGORIES = ['Design', 'Technology', 'Photography', 'Community', 'Lifestyle', 'Art'];

export default function GroupsPage() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const { items: groups, loading } = useSelector((state) => state.groups);

  const [categories, setCategories] = useState(['All', ...DEFAULT_CATEGORIES]);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [groupCategory, setGroupCategory] = useState('Community');
  const [privacy, setPrivacy] = useState('public');
  const [coverFile, setCoverFile] = useState(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    api
      .get('/groups/categories')
      .then((res) => {
        const merged = Array.from(new Set([...(res.data.categories || []), ...DEFAULT_CATEGORIES]));
        setCategories(['All', ...merged]);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    dispatch(fetchGroups({ q: search, category }));
  }, [dispatch, search, category]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    const formData = new FormData();
    formData.append('name', name.trim());
    formData.append('description', description.trim());
    formData.append('category', groupCategory);
    formData.append('privacy', privacy);
    if (coverFile) formData.append('cover', coverFile);

    const res = await dispatch(createGroup(formData));
    setCreating(false);
    if (createGroup.fulfilled.match(res)) {
      dispatch(addToast(`Created circle "${res.payload.name}"`, 'success'));
      setName('');
      setDescription('');
      setCoverFile(null);
      setCreateOpen(false);
    } else {
      dispatch(addToast(res.payload || 'Could not create circle', 'error'));
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">Circles</h1>
          <p className="text-xs text-muted">
            Focused communities for topics, neighborhoods, and shared craft.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-card transition hover:opacity-90"
        >
          <Plus className="h-4 w-4" /> Create circle
        </button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                category === cat
                  ? 'bg-ink text-card'
                  : 'border border-line bg-card text-secondary hover:bg-subtle hover:text-ink'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter circles..."
          className="w-full rounded-full border border-line bg-card px-4 py-1.5 text-xs text-ink placeholder:text-muted focus:border-accent focus:outline-none sm:w-56"
        />
      </div>

      {loading && groups.length === 0 ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-64 animate-pulse rounded-2xl border border-line bg-card" />
          ))}
        </div>
      ) : groups.length === 0 ? (
        <div className="rounded-2xl border border-line bg-card p-10 text-center text-sm text-muted">
          No circles match your search. Start one!
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {groups.map((group) => {
            const isMember = group.members?.some((m) => String(m._id || m) === String(user?._id));
            return (
              <article
                key={group._id}
                className="flex flex-col overflow-hidden rounded-2xl border border-line bg-card shadow-xs transition hover:border-line-strong"
              >
                <Link to={`/groups/${group.slug}`} className="block h-36 overflow-hidden bg-subtle">
                  {group.coverPhoto && (
                    <img
                      src={resolveMediaUrl(group.coverPhoto)}
                      alt={group.name}
                      className="h-full w-full object-cover transition duration-300 hover:scale-[1.02]"
                    />
                  )}
                </Link>
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="flex items-center gap-2 text-[11px] font-medium text-muted">
                      <span className="rounded-full bg-subtle px-2 py-0.5 text-secondary">
                        {group.category}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        {group.privacy === 'private' ? (
                          <Lock className="h-3 w-3" />
                        ) : (
                          <Globe2 className="h-3 w-3" />
                        )}
                        {group.privacy}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3 w-3" /> {group.members?.length || 0}
                      </span>
                    </div>
                    <Link
                      to={`/groups/${group.slug}`}
                      className="mt-2 block font-display text-base font-bold text-ink hover:underline"
                    >
                      {group.name}
                    </Link>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-secondary">
                      {group.description || 'A community space on Alap.'}
                    </p>
                  </div>

                  <div className="mt-4 flex gap-2">
                    <Link
                      to={`/groups/${group.slug}`}
                      className="flex-1 rounded-xl border border-line bg-subtle py-2 text-center text-xs font-semibold text-ink transition hover:bg-hover"
                    >
                      Open
                    </Link>
                    <button
                      type="button"
                      onClick={() => dispatch(toggleGroupMembership(group._id))}
                      className={`flex-1 rounded-xl py-2 text-xs font-semibold transition ${
                        isMember
                          ? 'border border-line bg-card text-secondary hover:bg-danger-soft hover:text-danger'
                          : 'bg-accent text-accent-ink hover:bg-accent-hover'
                      }`}
                    >
                      {isMember ? 'Joined' : 'Join circle'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create Group Dialog */}
      <ModalDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create a new circle"
      >
        <form onSubmit={handleCreate} className="space-y-4 p-5">
          <div className="space-y-1">
            <label htmlFor="grp-name" className="text-xs font-semibold text-secondary">
              Circle name
            </label>
            <input
              id="grp-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Dhaka Minimal Architecture"
              className="w-full rounded-xl border border-line bg-canvas px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="grp-cat" className="text-xs font-semibold text-secondary">
                Category
              </label>
              <select
                id="grp-cat"
                value={groupCategory}
                onChange={(e) => setGroupCategory(e.target.value)}
                className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink"
              >
                {categories.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="grp-priv" className="text-xs font-semibold text-secondary">
                Privacy
              </label>
              <select
                id="grp-priv"
                value={privacy}
                onChange={(e) => setPrivacy(e.target.value)}
                className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink"
              >
                <option value="public">Public</option>
                <option value="private">Private</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="grp-desc" className="text-xs font-semibold text-secondary">
              Description
            </label>
            <textarea
              id="grp-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What brings members together here?"
              className="w-full resize-none rounded-xl border border-line bg-canvas px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-subtle px-3.5 py-2 text-xs font-medium text-ink hover:bg-hover">
            <ImagePlus className="h-4 w-4 text-accent" />
            {coverFile ? coverFile.name : 'Upload cover image (optional)'}
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setCoverFile(e.target.files?.[0] || null)}
              className="sr-only"
            />
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-xl border border-line px-4 py-2 text-xs font-semibold text-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="rounded-xl bg-ink px-5 py-2 text-xs font-semibold text-card disabled:opacity-50"
            >
              {creating ? 'Creating...' : 'Create circle'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
