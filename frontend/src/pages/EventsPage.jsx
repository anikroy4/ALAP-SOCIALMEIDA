import {
  CalendarDays,
  Check,
  Globe2,
  ImagePlus,
  MapPin,
  Plus,
  Star,
  Trash2,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import Avatar from '../components/common/Avatar';
import ModalDialog from '../components/common/ModalDialog';
import {
  createEvent,
  deleteEvent,
  fetchEvents,
  rsvpEvent,
  setEventsFilter,
} from '../store/slices/eventsSlice';
import { addToast } from '../store/slices/uiSlice';
import { formatEventDate, resolveMediaUrl } from '../utils/format';

const FILTERS = [
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'going', label: 'Going' },
  { id: 'interested', label: 'Interested' },
  { id: 'hosting', label: 'Hosting' },
  { id: 'past', label: 'Past' },
];

const CATEGORIES = ['Social', 'Design', 'Technology', 'Photography', 'Music', 'Sports', 'Other'];

export default function EventsPage() {
  const dispatch = useDispatch();
  const me = useSelector((state) => state.auth.user);
  const { items: events, filter, loading } = useSelector((state) => state.events);

  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [coverFile, setCoverFile] = useState(null);
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Social',
    startsAt: '',
    endsAt: '',
    isOnline: false,
    location: '',
  });

  useEffect(() => {
    dispatch(fetchEvents(filter));
  }, [dispatch, filter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.startsAt) return;
    setCreating(true);
    const fd = new FormData();
    fd.append('title', form.title.trim());
    fd.append('description', form.description.trim());
    fd.append('category', form.category);
    fd.append('startsAt', new Date(form.startsAt).toISOString());
    if (form.endsAt) fd.append('endsAt', new Date(form.endsAt).toISOString());
    fd.append('isOnline', String(form.isOnline));
    fd.append('location', form.location.trim());
    if (coverFile) fd.append('cover', coverFile);

    const res = await dispatch(createEvent(fd));
    setCreating(false);
    if (createEvent.fulfilled.match(res)) {
      dispatch(addToast(`Event "${res.payload.title}" created`, 'success'));
      setCreateOpen(false);
      setCoverFile(null);
      setForm({
        title: '',
        description: '',
        category: 'Social',
        startsAt: '',
        endsAt: '',
        isOnline: false,
        location: '',
      });
    } else {
      dispatch(addToast(res.payload || 'Could not create event', 'error'));
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">Events</h1>
          <p className="text-xs text-muted">
            Host meetups, online workshops, and local gatherings with live RSVPs.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-card transition hover:opacity-90"
        >
          <Plus className="h-4 w-4" /> Create event
        </button>
      </div>

      <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => dispatch(setEventsFilter(f.id))}
            className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              filter === f.id
                ? 'bg-ink text-card'
                : 'border border-line bg-card text-secondary hover:bg-subtle hover:text-ink'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading && events.length === 0 ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[1, 2].map((n) => (
            <div key={n} className="h-72 animate-pulse rounded-2xl border border-line bg-card" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-line bg-card p-10 text-center">
          <CalendarDays className="mx-auto h-8 w-8 text-muted" />
          <p className="mt-3 font-display text-base font-bold text-ink">No events here yet</p>
          <p className="mt-1 text-xs text-muted">Create an event or switch filters to explore.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {events.map((ev) => {
            const isHost = ev.host?._id === me?._id;
            const isGoing = ev.going?.some((u) => (u._id || u) === me?._id);
            const isInterested = ev.interested?.some((u) => (u._id || u) === me?._id);
            const dateObj = new Date(ev.startsAt);

            return (
              <article
                key={ev._id}
                className="flex flex-col overflow-hidden rounded-2xl border border-line bg-card shadow-xs"
              >
                <div className="relative h-40 bg-subtle">
                  {ev.coverPhoto && (
                    <img
                      src={resolveMediaUrl(ev.coverPhoto)}
                      alt={ev.title}
                      className="h-full w-full object-cover"
                    />
                  )}
                  <div className="absolute top-3 left-3 flex h-12 w-12 flex-col items-center justify-center rounded-xl bg-card/95 leading-none shadow-sm backdrop-blur-xs">
                    <span className="text-[10px] font-bold tracking-wider text-danger uppercase">
                      {dateObj.toLocaleDateString(undefined, { month: 'short' })}
                    </span>
                    <span className="font-display text-lg font-extrabold text-ink">
                      {dateObj.getDate()}
                    </span>
                  </div>
                  <span className="absolute top-3 right-3 rounded-full bg-ink/80 px-2.5 py-1 text-[10px] font-semibold text-card backdrop-blur-xs">
                    {ev.category}
                  </span>
                </div>

                <div className="flex flex-1 flex-col justify-between space-y-4 p-4">
                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold text-accent">
                      {formatEventDate(ev.startsAt)}
                    </p>
                    <h2 className="font-display text-base font-bold text-ink">{ev.title}</h2>
                    <p className="flex items-center gap-1.5 text-xs text-muted">
                      {ev.isOnline ? (
                        <Globe2 className="h-3.5 w-3.5 shrink-0" />
                      ) : (
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                      )}
                      <span className="truncate">{ev.location || 'Online'}</span>
                    </p>
                    {ev.description && (
                      <p className="line-clamp-2 text-xs leading-relaxed text-secondary">
                        {ev.description}
                      </p>
                    )}

                    <div className="flex items-center justify-between pt-1 text-xs text-muted">
                      <Link
                        to={`/profile/${ev.host?.username}`}
                        className="flex items-center gap-1.5 hover:text-ink"
                      >
                        <Avatar user={ev.host} size="xs" />
                        <span>Hosted by {ev.host?.name?.split(' ')[0]}</span>
                      </Link>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" />
                        {ev.going?.length || 0} going · {ev.interested?.length || 0} interested
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 border-t border-line pt-3">
                    <button
                      type="button"
                      onClick={() =>
                        dispatch(
                          rsvpEvent({ eventId: ev._id, status: isGoing ? 'none' : 'going' })
                        )
                      }
                      className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
                        isGoing
                          ? 'bg-accent text-accent-ink'
                          : 'border border-line bg-subtle text-ink hover:bg-hover'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                      {isGoing ? 'Going' : 'Attend'}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        dispatch(
                          rsvpEvent({
                            eventId: ev._id,
                            status: isInterested ? 'none' : 'interested',
                          })
                        )
                      }
                      className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
                        isInterested
                          ? 'bg-accent-soft text-accent ring-1 ring-accent/30'
                          : 'border border-line bg-card text-secondary hover:bg-subtle'
                      }`}
                    >
                      <Star className={`h-3.5 w-3.5 ${isInterested ? 'fill-current' : ''}`} />
                      Interested
                    </button>

                    {isHost && (
                      <button
                        type="button"
                        onClick={async () => {
                          await dispatch(deleteEvent(ev._id));
                          dispatch(addToast('Event cancelled'));
                        }}
                        aria-label="Cancel event"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line text-muted hover:bg-danger-soft hover:text-danger"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create Event Dialog */}
      <ModalDialog open={createOpen} onClose={() => setCreateOpen(false)} title="Create an event">
        <form onSubmit={handleCreate} className="space-y-4 p-5">
          <div className="space-y-1">
            <label htmlFor="ev-title" className="text-xs font-semibold text-secondary">
              Event title
            </label>
            <input
              id="ev-title"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Saturday Morning Coffee & Design Walk"
              className="w-full rounded-xl border border-line bg-canvas px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="ev-start" className="text-xs font-semibold text-secondary">
                Starts at
              </label>
              <input
                id="ev-start"
                type="datetime-local"
                required
                value={form.startsAt}
                onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
                className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="ev-end" className="text-xs font-semibold text-secondary">
                Ends at (optional)
              </label>
              <input
                id="ev-end"
                type="datetime-local"
                value={form.endsAt}
                onChange={(e) => setForm({ ...form, endsAt: e.target.value })}
                className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="ev-cat" className="text-xs font-semibold text-secondary">
                Category
              </label>
              <select
                id="ev-cat"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="ev-loc" className="text-xs font-semibold text-secondary">
                {form.isOnline ? 'Meeting link / platform' : 'Location'}
              </label>
              <input
                id="ev-loc"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder={form.isOnline ? 'e.g. Google Meet' : 'e.g. Dhanmondi, Dhaka'}
                className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-ink">
            <input
              type="checkbox"
              checked={form.isOnline}
              onChange={(e) => setForm({ ...form, isOnline: e.target.checked })}
              className="h-4 w-4 accent-accent"
            />
            This is an online event
          </label>

          <div className="space-y-1">
            <label htmlFor="ev-desc" className="text-xs font-semibold text-secondary">
              Details
            </label>
            <textarea
              id="ev-desc"
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="What should attendees expect?"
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
              {creating ? 'Creating...' : 'Create event'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
