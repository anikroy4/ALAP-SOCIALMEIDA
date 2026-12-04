import {
  BarChart3,
  Globe2,
  ImagePlus,
  Lock,
  MapPin,
  Plus,
  Smile,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import api from '../../services/api';
import { createPost } from '../../store/slices/postsSlice';
import { addToast } from '../../store/slices/uiSlice';
import { FEELINGS, QUICK_EMOJIS } from '../../utils/format';
import Avatar from '../common/Avatar';

export default function PostComposer({ groupId = null, onCreated = null, placeholder }) {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const friends = useSelector((state) => state.friends.friends);
  const creating = useSelector((state) => state.posts.creating);

  const [content, setContent] = useState('');
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [dragging, setDragging] = useState(false);
  const [feeling, setFeeling] = useState('');
  const [showFeeling, setShowFeeling] = useState(false);
  const [showEmoji, setShowEmoji] = useState(false);
  const [location, setLocation] = useState('');
  const [showLocation, setShowLocation] = useState(false);
  const [privacy, setPrivacy] = useState(user?.privacy?.defaultPostAudience || 'public');

  const [showPoll, setShowPoll] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState(['', '']);
  const [remoteMentions, setRemoteMentions] = useState([]);
  const textareaRef = useRef(null);

  // Detect active @mention query right before cursor
  const mentionMatch = content.match(/(?:^|\s)@([a-z0-9._-]*)$/i);
  const mentionQuery = mentionMatch ? mentionMatch[1].toLowerCase() : null;

  useEffect(() => {
    if (mentionQuery === null || mentionQuery.length < 1) {
      setRemoteMentions([]);
      return undefined;
    }
    const timer = setTimeout(() => {
      api
        .get('/users/search', { params: { q: mentionQuery, limit: 6 } })
        .then((res) => setRemoteMentions(res.data.users || []))
        .catch(() => {});
    }, 180);
    return () => clearTimeout(timer);
  }, [mentionQuery]);

  const mentionCandidates = (() => {
    if (mentionQuery === null) return [];
    const localMatches = friends.filter(
      (f) =>
        f.username.toLowerCase().includes(mentionQuery) ||
        f.name.toLowerCase().includes(mentionQuery)
    );
    const seen = new Set(localMatches.map((u) => u._id));
    const merged = [...localMatches, ...remoteMentions.filter((u) => !seen.has(u._id))];
    return merged.slice(0, 6);
  })();

  const insertMention = (username) => {
    setContent((prev) => prev.replace(/@([a-z0-9._-]*)$/i, `@${username} `));
    textareaRef.current?.focus();
  };

  const appendFiles = (fileList) => {
    const selected = Array.from(fileList || [])
      .filter((f) => f.type.startsWith('image/') || f.type.startsWith('video/'))
      .slice(0, 6 - files.length);
    if (!selected.length) return;
    setFiles((prev) => [...prev, ...selected]);
    setPreviews((prev) => [
      ...prev,
      ...selected.map((f) => ({ url: URL.createObjectURL(f), type: f.type })),
    ]);
  };

  const removeFile = (idx) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
    setPreviews((prev) => prev.filter((_, i) => i !== idx));
  };

  const resetForm = () => {
    setContent('');
    setFiles([]);
    setPreviews([]);
    setFeeling('');
    setLocation('');
    setShowFeeling(false);
    setShowEmoji(false);
    setShowLocation(false);
    setShowPoll(false);
    setPollQuestion('');
    setPollOptions(['', '']);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validPollOpts = pollOptions.map((o) => o.trim()).filter(Boolean);
    const hasPoll = showPoll && pollQuestion.trim() && validPollOpts.length >= 2;

    if (!content.trim() && files.length === 0 && !hasPoll) return;

    const formData = new FormData();
    formData.append('content', content.trim());
    formData.append('privacy', privacy);
    if (feeling) formData.append('feeling', feeling);
    if (location.trim()) formData.append('location', location.trim());
    if (groupId) formData.append('groupId', groupId);
    if (hasPoll) {
      formData.append(
        'poll',
        JSON.stringify({ question: pollQuestion.trim(), options: validPollOpts })
      );
    }
    for (const file of files) formData.append('media', file);

    const res = await dispatch(createPost(formData));
    if (createPost.fulfilled.match(res)) {
      dispatch(addToast('Post published', 'success'));
      onCreated?.(res.payload);
      resetForm();
    } else {
      dispatch(addToast(res.payload || 'Could not publish post', 'error'));
    }
  };

  const PrivacyIcon = privacy === 'public' ? Globe2 : privacy === 'friends' ? Users : Lock;

  return (
    <form
      onSubmit={handleSubmit}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        appendFiles(e.dataTransfer.files);
      }}
      className={`rounded-2xl border bg-card p-4 shadow-xs transition ${
        dragging ? 'border-accent ring-2 ring-accent/25' : 'border-line'
      }`}
    >
      <div className="flex gap-3">
        <Avatar user={user} size="md" />
        <div className="relative min-w-0 flex-1 space-y-3">
          <textarea
            ref={textareaRef}
            rows={content.length > 100 ? 4 : 2}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={
              placeholder ||
              `Share a thought, #hashtag, or @mention, ${user?.name?.split(' ')[0] || 'friend'}…`
            }
            className="w-full resize-none bg-transparent pt-1 text-[15px] leading-relaxed text-ink placeholder:text-muted focus:outline-none"
          />

          {/* Live @mention autocomplete */}
          {mentionCandidates.length > 0 && (
            <div className="animate-fade-up rounded-2xl border border-line bg-card p-1.5 shadow-lg">
              {mentionCandidates.map((friend) => (
                <button
                  key={friend._id}
                  type="button"
                  onClick={() => insertMention(friend.username)}
                  className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-xs hover:bg-subtle"
                >
                  <Avatar user={friend} size="xs" />
                  <span className="font-semibold text-ink">{friend.name}</span>
                  <span className="text-muted">@{friend.username}</span>
                </button>
              ))}
            </div>
          )}

          {/* Selected Feeling & Location Tags */}
          {(feeling || location) && (
            <div className="flex flex-wrap gap-1.5 text-xs">
              {feeling && (
                <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2.5 py-1 font-medium text-accent">
                  Feeling {feeling}
                  <button type="button" onClick={() => setFeeling('')} aria-label="Clear feeling">
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}
              {location && (
                <span className="inline-flex items-center gap-1 rounded-full bg-subtle px-2.5 py-1 font-medium text-secondary">
                  <MapPin className="h-3 w-3" /> {location}
                  <button type="button" onClick={() => setLocation('')} aria-label="Clear location">
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}
            </div>
          )}

          {/* Media Previews */}
          {previews.length > 0 && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {previews.map((item, idx) => (
                <div
                  key={item.url}
                  className="relative aspect-square overflow-hidden rounded-xl border border-line bg-subtle"
                >
                  {item.type.startsWith('video/') ? (
                    <video src={item.url} className="h-full w-full object-cover" />
                  ) : (
                    <img src={item.url} alt="" className="h-full w-full object-cover" />
                  )}
                  <button
                    type="button"
                    onClick={() => removeFile(idx)}
                    aria-label="Remove attachment"
                    className="absolute top-1.5 right-1.5 rounded-full bg-black/65 p-1 text-white hover:bg-black"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Emoji Picker */}
          {showEmoji && (
            <div className="flex flex-wrap gap-1 rounded-xl border border-line bg-canvas p-2">
              {QUICK_EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setContent((prev) => `${prev}${em}`)}
                  className="rounded-lg p-1.5 text-base transition hover:bg-subtle"
                >
                  {em}
                </button>
              ))}
            </div>
          )}

          {/* Feeling Selector */}
          {showFeeling && (
            <div className="flex flex-wrap gap-1.5 rounded-xl border border-line bg-canvas p-2.5">
              {FEELINGS.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => {
                    setFeeling(f);
                    setShowFeeling(false);
                  }}
                  className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                    feeling === f
                      ? 'bg-accent text-accent-ink'
                      : 'bg-card text-secondary hover:bg-subtle hover:text-ink'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          )}

          {/* Location Input */}
          {showLocation && (
            <div className="flex items-center gap-2 rounded-xl border border-line bg-canvas px-3 py-2">
              <MapPin className="h-4 w-4 text-muted" />
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Add city or place..."
                className="flex-1 bg-transparent text-xs text-ink placeholder:text-muted focus:outline-none"
              />
            </div>
          )}

          {/* Interactive Poll Builder */}
          {showPoll && (
            <div className="space-y-2 rounded-xl border border-line bg-canvas p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-secondary">Create Poll</span>
                <button
                  type="button"
                  onClick={() => setShowPoll(false)}
                  className="text-xs text-muted hover:text-ink"
                >
                  Remove
                </button>
              </div>
              <input
                type="text"
                value={pollQuestion}
                onChange={(e) => setPollQuestion(e.target.value)}
                placeholder="Ask a question..."
                className="w-full rounded-lg border border-line bg-card px-3 py-1.5 text-xs text-ink placeholder:text-muted focus:border-accent focus:outline-none"
              />
              {pollOptions.map((opt, idx) => (
                <div key={idx} className="flex gap-1.5">
                  <input
                    type="text"
                    value={opt}
                    onChange={(e) =>
                      setPollOptions((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                    }
                    placeholder={`Option ${idx + 1}`}
                    className="flex-1 rounded-lg border border-line bg-card px-3 py-1.5 text-xs text-ink placeholder:text-muted focus:border-accent focus:outline-none"
                  />
                  {pollOptions.length > 2 && (
                    <button
                      type="button"
                      onClick={() => setPollOptions((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove poll option"
                      className="rounded-lg px-2 text-muted hover:bg-subtle hover:text-danger"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
              {pollOptions.length < 5 && (
                <button
                  type="button"
                  onClick={() => setPollOptions((prev) => [...prev, ''])}
                  className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
                >
                  <Plus className="h-3.5 w-3.5" /> Add option
                </button>
              )}
            </div>
          )}

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
            <div className="flex flex-wrap items-center gap-0.5">
              <label
                title="Add photo or video (or drag & drop)"
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-secondary transition hover:bg-subtle hover:text-ink"
              >
                <ImagePlus className="h-4 w-4 text-success" />
                <span className="hidden sm:inline">Media</span>
                <input
                  type="file"
                  accept="image/*,video/*"
                  multiple
                  onChange={(e) => appendFiles(e.target.files)}
                  className="sr-only"
                />
              </label>

              <button
                type="button"
                onClick={() => setShowPoll((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition ${
                  showPoll ? 'bg-accent-soft text-accent' : 'text-secondary hover:bg-subtle hover:text-ink'
                }`}
              >
                <BarChart3 className="h-4 w-4 text-accent" />
                <span className="hidden sm:inline">Poll</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowEmoji((v) => !v);
                  setShowFeeling(false);
                }}
                aria-label="Add emoji"
                className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition ${
                  showEmoji ? 'bg-accent-soft text-accent' : 'text-secondary hover:bg-subtle hover:text-ink'
                }`}
              >
                <Smile className="h-4 w-4 text-warning" />
                <span className="hidden sm:inline">Emoji</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowFeeling((v) => !v);
                  setShowEmoji(false);
                }}
                aria-label="Add feeling"
                className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition ${
                  showFeeling ? 'bg-accent-soft text-accent' : 'text-secondary hover:bg-subtle hover:text-ink'
                }`}
              >
                <Sparkles className="h-4 w-4 text-accent" />
                <span className="hidden sm:inline">Feeling</span>
              </button>

              <button
                type="button"
                onClick={() => setShowLocation((v) => !v)}
                aria-label="Add place"
                className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition ${
                  showLocation ? 'bg-accent-soft text-accent' : 'text-secondary hover:bg-subtle hover:text-ink'
                }`}
              >
                <MapPin className="h-4 w-4 text-danger" />
                <span className="hidden sm:inline">Place</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              {!groupId && (
                <div className="relative inline-flex items-center">
                  <PrivacyIcon className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-muted" />
                  <select
                    aria-label="Post audience"
                    value={privacy}
                    onChange={(e) => setPrivacy(e.target.value)}
                    className="rounded-xl border border-line bg-subtle py-1.5 pr-2.5 pl-7 text-xs font-medium text-secondary focus:border-accent focus:outline-none"
                  >
                    <option value="public">Public</option>
                    <option value="friends">Friends</option>
                    <option value="only_me">Only me</option>
                  </select>
                </div>
              )}

              <button
                type="submit"
                disabled={
                  creating || (!content.trim() && files.length === 0 && (!showPoll || !pollQuestion.trim()))
                }
                className="rounded-xl bg-ink px-4 py-1.5 text-xs font-semibold text-card transition hover:opacity-90 disabled:opacity-40"
              >
                {creating ? 'Posting...' : 'Post'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
