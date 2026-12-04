import { CheckCircle2, ImagePlus, MapPin, MessageCircle, Plus, Tag, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import Avatar from '../components/common/Avatar';
import ModalDialog from '../components/common/ModalDialog';
import { sendChatMessage, startConversation } from '../store/slices/chatSlice';
import {
  createListing,
  deleteListing,
  fetchListings,
  toggleListingStatus,
} from '../store/slices/marketplaceSlice';
import { addToast } from '../store/slices/uiSlice';
import { formatRelativeTime, resolveMediaUrl } from '../utils/format';

const CATEGORIES = [
  'All',
  'Electronics',
  'Furniture',
  'Books',
  'Vehicles',
  'Fashion',
  'Home & Garden',
  'Other',
];

export default function MarketplacePage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const me = useSelector((state) => state.auth.user);
  const { items: listings, loading } = useSelector((state) => state.marketplace);

  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);

  const [form, setForm] = useState({
    title: '',
    price: '',
    category: 'Electronics',
    condition: 'Like New',
    location: me?.location || '',
    description: '',
  });
  const [files, setFiles] = useState([]);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    dispatch(fetchListings({ q: search, category }));
  }, [dispatch, search, category]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreating(true);
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    files.forEach((f) => fd.append('images', f));

    const res = await dispatch(createListing(fd));
    setCreating(false);
    if (createListing.fulfilled.match(res)) {
      dispatch(addToast('Listing published to Marketplace', 'success'));
      setCreateOpen(false);
      setForm({
        title: '',
        price: '',
        category: 'Electronics',
        condition: 'Like New',
        location: me?.location || '',
        description: '',
      });
      setFiles([]);
    } else {
      dispatch(addToast(res.payload || 'Failed to create listing', 'error'));
    }
  };

  const handleMessageSeller = async (listing) => {
    const res = await dispatch(startConversation(listing.seller._id));
    if (startConversation.fulfilled.match(res)) {
      await dispatch(
        sendChatMessage({
          conversationId: res.payload._id,
          text: `Hi ${listing.seller.name.split(' ')[0]}, is "${listing.title}" ($${listing.price}) still available?`,
        })
      );
      setSelected(null);
      navigate('/messages');
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
            Marketplace
          </h1>
          <p className="text-xs text-muted">
            Buy and sell thoughtfully curated items within the Alap community.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-card transition hover:opacity-90"
        >
          <Plus className="h-4 w-4" /> Sell an item
        </button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                category === c
                  ? 'bg-ink text-card'
                  : 'border border-line bg-card text-secondary hover:bg-subtle hover:text-ink'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search listings..."
          className="w-full rounded-full border border-line bg-card px-4 py-1.5 text-xs text-ink placeholder:text-muted focus:border-accent focus:outline-none sm:w-60"
        />
      </div>

      {loading && listings.length === 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-72 animate-pulse rounded-2xl border border-line bg-card" />
          ))}
        </div>
      ) : listings.length === 0 ? (
        <div className="rounded-2xl border border-line bg-card p-10 text-center text-sm text-muted">
          No items listed in this category yet.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((item) => (
            <button
              key={item._id}
              type="button"
              onClick={() => setSelected(item)}
              className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-card text-left shadow-xs transition hover:border-line-strong"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-subtle">
                {item.images?.[0] && (
                  <img
                    src={resolveMediaUrl(item.images[0])}
                    alt={item.title}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                  />
                )}
                <span className="absolute top-2.5 left-2.5 rounded-full bg-ink/85 px-2.5 py-1 text-xs font-bold text-card backdrop-blur-xs">
                  ${item.price}
                </span>
                {item.status === 'sold' && (
                  <span className="absolute top-2.5 right-2.5 rounded-full bg-danger px-2.5 py-1 text-[10px] font-bold tracking-wider text-white uppercase">
                    Sold
                  </span>
                )}
              </div>
              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <p className="line-clamp-1 font-display text-sm font-bold text-ink">
                    {item.title}
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-xs text-muted">
                    <MapPin className="h-3 w-3" /> {item.location} · {item.condition}
                  </p>
                </div>
                <div className="mt-3 flex items-center gap-2 border-t border-line pt-3">
                  <Avatar user={item.seller} size="xs" />
                  <span className="truncate text-xs font-medium text-secondary">
                    {item.seller?.name}
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Listing Detail Dialog */}
      <ModalDialog
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.title || 'Listing details'}
        size="lg"
      >
        {selected && (
          <div className="grid gap-5 p-5 md:grid-cols-2">
            <img
              src={resolveMediaUrl(selected.images?.[0])}
              alt={selected.title}
              className="aspect-square w-full rounded-2xl border border-line object-cover"
            />
            <div className="flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-display text-2xl font-extrabold text-ink">
                    ${selected.price}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-subtle px-2.5 py-1 text-xs font-medium text-secondary">
                    <Tag className="h-3 w-3" /> {selected.condition}
                  </span>
                </div>

                <p className="text-xs text-muted">
                  {selected.category} · {selected.location} · Posted{' '}
                  {formatRelativeTime(selected.createdAt)}
                </p>

                <p className="text-sm leading-relaxed text-secondary">
                  {selected.description || 'No description provided.'}
                </p>

                <div className="flex items-center gap-2.5 rounded-2xl border border-line bg-canvas p-3">
                  <Avatar user={selected.seller} size="sm" />
                  <div>
                    <p className="text-xs font-semibold text-ink">{selected.seller?.name}</p>
                    <p className="text-[11px] text-muted">@{selected.seller?.username}</p>
                  </div>
                </div>
              </div>

              <div className="flex gap-2">
                {selected.seller?._id === me?._id ? (
                  <>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await dispatch(toggleListingStatus(selected._id));
                        if (toggleListingStatus.fulfilled.match(res)) setSelected(res.payload);
                      }}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-ink py-2.5 text-xs font-semibold text-card"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {selected.status === 'sold' ? 'Mark available' : 'Mark as sold'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await dispatch(deleteListing(selected._id));
                        setSelected(null);
                        dispatch(addToast('Listing deleted'));
                      }}
                      aria-label="Delete listing"
                      className="inline-flex items-center justify-center rounded-xl border border-line bg-danger-soft px-3.5 text-danger"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={selected.status === 'sold'}
                    onClick={() => handleMessageSeller(selected)}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-accent py-2.5 text-xs font-semibold text-accent-ink hover:bg-accent-hover disabled:opacity-50"
                  >
                    <MessageCircle className="h-4 w-4" />
                    {selected.status === 'sold' ? 'Item sold' : 'Message seller'}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </ModalDialog>

      {/* Create Listing Dialog */}
      <ModalDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Marketplace listing"
      >
        <form onSubmit={handleCreate} className="space-y-4 p-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1 sm:col-span-2">
              <label htmlFor="mk-title" className="text-xs font-semibold text-secondary">
                Title
              </label>
              <input
                id="mk-title"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Sony WH-1000XM5 Headphones"
                className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="mk-price" className="text-xs font-semibold text-secondary">
                Price (USD)
              </label>
              <input
                id="mk-price"
                type="number"
                min="0"
                step="1"
                required
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                placeholder="120"
                className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <label htmlFor="mk-cat" className="text-xs font-semibold text-secondary">
                Category
              </label>
              <select
                id="mk-cat"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink"
              >
                {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="mk-cond" className="text-xs font-semibold text-secondary">
                Condition
              </label>
              <select
                id="mk-cond"
                value={form.condition}
                onChange={(e) => setForm({ ...form, condition: e.target.value })}
                className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink"
              >
                {['New', 'Like New', 'Good', 'Fair'].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="mk-loc" className="text-xs font-semibold text-secondary">
                Location
              </label>
              <input
                id="mk-loc"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="City / area"
                className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="mk-desc" className="text-xs font-semibold text-secondary">
              Description
            </label>
            <textarea
              id="mk-desc"
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Include dimensions, condition notes, or pickup details..."
              className="w-full resize-none rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-subtle px-3.5 py-2 text-xs font-medium text-ink hover:bg-hover">
            <ImagePlus className="h-4 w-4 text-accent" />
            {files.length > 0 ? `${files.length} image(s) selected` : 'Upload item photos'}
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => setFiles(Array.from(e.target.files || []).slice(0, 4))}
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
              {creating ? 'Publishing...' : 'Publish listing'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
