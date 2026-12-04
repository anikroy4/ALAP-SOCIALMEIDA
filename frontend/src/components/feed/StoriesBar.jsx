import { ChevronLeft, ChevronRight, Eye, ImagePlus, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  createStory,
  deleteStory,
  markStoryViewed,
  reactToStory,
} from '../../store/slices/storiesSlice';
import { addToast } from '../../store/slices/uiSlice';
import {
  formatRelativeTime,
  resolveMediaUrl,
  STORY_GRADIENTS,
} from '../../utils/format';
import Avatar from '../common/Avatar';
import ModalDialog from '../common/ModalDialog';

export default function StoriesBar() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const storyGroups = useSelector((state) => state.stories.groups);

  const [createOpen, setCreateOpen] = useState(false);
  const [caption, setCaption] = useState('');
  const [background, setBackground] = useState(STORY_GRADIENTS[0]);
  const [mediaFile, setMediaFile] = useState(null);
  const [mediaPreview, setMediaPreview] = useState('');
  const [creating, setCreating] = useState(false);

  const [viewer, setViewer] = useState(null); // { groupIndex, storyIndex }

  const activeGroup = viewer ? storyGroups[viewer.groupIndex] : null;
  const activeStory = activeGroup ? activeGroup.stories[viewer.storyIndex] : null;

  useEffect(() => {
    if (!activeStory) return;
    dispatch(markStoryViewed(activeStory._id));

    const timer = setTimeout(() => {
      goNext();
    }, 6500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeStory?._id]);

  const goNext = () => {
    setViewer((prev) => {
      if (!prev) return null;
      const group = storyGroups[prev.groupIndex];
      if (!group) return null;
      if (prev.storyIndex + 1 < group.stories.length) {
        return { groupIndex: prev.groupIndex, storyIndex: prev.storyIndex + 1 };
      }
      if (prev.groupIndex + 1 < storyGroups.length) {
        return { groupIndex: prev.groupIndex + 1, storyIndex: 0 };
      }
      return null;
    });
  };

  const goPrev = () => {
    setViewer((prev) => {
      if (!prev) return null;
      if (prev.storyIndex > 0) {
        return { groupIndex: prev.groupIndex, storyIndex: prev.storyIndex - 1 };
      }
      if (prev.groupIndex > 0) {
        const prevGroup = storyGroups[prev.groupIndex - 1];
        return {
          groupIndex: prev.groupIndex - 1,
          storyIndex: Math.max(0, prevGroup.stories.length - 1),
        };
      }
      return prev;
    });
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMediaFile(file);
    setMediaPreview(URL.createObjectURL(file));
  };

  const handleCreateStory = async (e) => {
    e.preventDefault();
    if (!mediaFile && !caption.trim()) return;
    setCreating(true);
    const formData = new FormData();
    formData.append('caption', caption.trim());
    formData.append('background', background);
    if (mediaFile) formData.append('media', mediaFile);

    const res = await dispatch(createStory(formData));
    setCreating(false);
    if (createStory.fulfilled.match(res)) {
      dispatch(addToast('Story shared for 24 hours', 'success'));
      setCaption('');
      setMediaFile(null);
      setMediaPreview('');
      setCreateOpen(false);
    } else {
      dispatch(addToast(res.payload || 'Failed to publish story', 'error'));
    }
  };

  return (
    <section aria-label="Stories" className="rounded-2xl border border-line bg-card p-3.5">
      <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-0.5">
        {/* Create Story Tile */}
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="group relative flex h-36 w-26 shrink-0 flex-col justify-between overflow-hidden rounded-2xl border border-dashed border-line-strong bg-subtle p-2.5 text-left transition hover:border-accent hover:bg-hover"
        >
          <Avatar user={user} size="sm" />
          <div className="space-y-1">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-accent text-accent-ink shadow-xs transition group-hover:scale-105">
              <Plus className="h-4 w-4" />
            </span>
            <p className="text-xs font-semibold text-ink">Add story</p>
          </div>
        </button>

        {/* Active Story Tiles */}
        {storyGroups.map((group, gIdx) => {
          const latest = group.stories[0];
          const bgImg = resolveMediaUrl(latest?.mediaUrl);
          return (
            <button
              key={group.author._id}
              type="button"
              onClick={() => setViewer({ groupIndex: gIdx, storyIndex: 0 })}
              className="group relative flex h-36 w-26 shrink-0 flex-col justify-between overflow-hidden rounded-2xl border border-line p-2.5 text-left text-white transition hover:scale-[1.02]"
              style={
                bgImg
                  ? {
                      backgroundImage: `linear-gradient(to top, rgba(12,13,16,0.78), rgba(12,13,16,0.18)), url("${bgImg}")`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                    }
                  : { background: latest?.background || STORY_GRADIENTS[0] }
              }
            >
              <Avatar user={group.author} size="xs" ring={group.hasUnviewed} />
              <div>
                {!bgImg && latest?.caption && (
                  <p className="mb-1 line-clamp-2 text-[10px] leading-tight text-white/90">
                    {latest.caption}
                  </p>
                )}
                <p className="truncate text-xs font-semibold text-white">
                  {group.author._id === user?._id ? 'Your story' : group.author.name.split(' ')[0]}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Create Story Dialog */}
      <ModalDialog open={createOpen} onClose={() => setCreateOpen(false)} title="Create a story">
        <form onSubmit={handleCreateStory} className="space-y-4 p-5">
          {/* Live Story Preview */}
          <div
            className="relative flex h-64 flex-col items-center justify-center overflow-hidden rounded-2xl p-6 text-center text-white"
            style={
              mediaPreview
                ? {
                    backgroundImage: `linear-gradient(to top, rgba(0,0,0,0.65), rgba(0,0,0,0.15)), url("${mediaPreview}")`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }
                : { background }
            }
          >
            {mediaPreview && (
              <button
                type="button"
                onClick={() => {
                  setMediaFile(null);
                  setMediaPreview('');
                }}
                aria-label="Remove story photo"
                className="absolute top-3 right-3 rounded-full bg-black/60 p-1.5 text-white hover:bg-black/80"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            <p className="max-w-xs text-lg font-semibold leading-snug drop-shadow">
              {caption || 'Write a short moment or add a photo...'}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              {STORY_GRADIENTS.map((grad) => (
                <button
                  key={grad}
                  type="button"
                  onClick={() => setBackground(grad)}
                  aria-label="Select story background"
                  className={`h-6 w-6 rounded-full border-2 transition ${
                    background === grad ? 'scale-110 border-ink' : 'border-transparent'
                  }`}
                  style={{ background: grad }}
                />
              ))}
            </div>

            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-line bg-subtle px-3 py-1.5 text-xs font-medium text-ink transition hover:bg-hover">
              <ImagePlus className="h-4 w-4 text-accent" />
              Add photo
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
          </div>

          <textarea
            rows={2}
            maxLength={280}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Share what's happening right now..."
            className="w-full resize-none rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none"
          />

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-xl border border-line px-4 py-2 text-xs font-semibold text-secondary hover:bg-subtle"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating || (!mediaFile && !caption.trim())}
              className="rounded-xl bg-accent px-5 py-2 text-xs font-semibold text-accent-ink transition hover:bg-accent-hover disabled:opacity-50"
            >
              {creating ? 'Sharing...' : 'Share story'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Interactive Story Viewer Dialog */}
      <ModalDialog
        open={Boolean(activeStory)}
        onClose={() => setViewer(null)}
        title={activeGroup ? `${activeGroup.author.name}'s story` : 'Story'}
        size="story"
        hideHeader
      >
        {activeStory && activeGroup && (
          <div
            className="relative flex h-[560px] flex-col justify-between p-4 text-white"
            style={
              activeStory.mediaUrl
                ? {
                    backgroundImage: `linear-gradient(to bottom, rgba(0,0,0,0.6), transparent 30%, rgba(0,0,0,0.75)), url("${resolveMediaUrl(
                      activeStory.mediaUrl
                    )}")`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }
                : { background: activeStory.background || STORY_GRADIENTS[0] }
            }
          >
            {/* Top Progress + Author */}
            <div className="space-y-3">
              <div className="flex gap-1">
                {activeGroup.stories.map((s, idx) => (
                  <div
                    key={s._id}
                    className="h-1 flex-1 overflow-hidden rounded-full bg-white/25"
                  >
                    <div
                      className={`h-full rounded-full bg-white transition-all duration-300 ${
                        idx <= viewer.storyIndex ? 'w-full' : 'w-0'
                      }`}
                    />
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Avatar user={activeGroup.author} size="sm" />
                  <div>
                    <p className="text-sm font-semibold">{activeGroup.author.name}</p>
                    <p className="text-[11px] text-white/75">
                      {formatRelativeTime(activeStory.createdAt)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {activeGroup.author._id === user?._id && (
                    <button
                      type="button"
                      onClick={async () => {
                        await dispatch(deleteStory(activeStory._id));
                        setViewer(null);
                        dispatch(addToast('Story deleted', 'neutral'));
                      }}
                      aria-label="Delete story"
                      className="rounded-full p-2 text-white/80 hover:bg-white/15 hover:text-white"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setViewer(null)}
                    aria-label="Close story viewer"
                    className="rounded-full p-2 text-white/80 hover:bg-white/15 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Center Caption & Nav Buttons */}
            <div className="relative flex flex-1 items-center justify-center px-6 text-center">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous story"
                className="absolute left-0 rounded-full bg-black/30 p-2 text-white/90 hover:bg-black/50"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              {activeStory.caption && (
                <p
                  className={`${
                    activeStory.mediaUrl
                      ? 'mt-auto mb-3 rounded-xl bg-black/45 px-4 py-2 text-sm backdrop-blur-xs'
                      : 'text-xl font-bold leading-snug'
                  }`}
                >
                  {activeStory.caption}
                </p>
              )}
              <button
                type="button"
                onClick={goNext}
                aria-label="Next story"
                className="absolute right-0 rounded-full bg-black/30 p-2 text-white/90 hover:bg-black/50"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>

            {/* Bottom Views & Quick React */}
            <div className="flex items-center justify-between border-t border-white/15 pt-3">
              <span className="inline-flex items-center gap-1.5 text-xs text-white/80">
                <Eye className="h-3.5 w-3.5" />
                {activeStory.viewers?.length || 0} views
              </span>
              <div className="flex items-center gap-1">
                {['❤️', '🔥', '😂', '😮', '👏'].map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={async () => {
                      await dispatch(reactToStory({ storyId: activeStory._id, emoji }));
                      dispatch(addToast(`Reacted ${emoji} to story`, 'success'));
                    }}
                    className="rounded-full px-1.5 py-1 text-base transition hover:scale-125 hover:bg-white/15"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </ModalDialog>
    </section>
  );
}
