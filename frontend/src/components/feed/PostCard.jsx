import {
  BadgeCheck,
  Bookmark,
  EyeOff,
  Globe2,
  Heart,
  Link2,
  Lock,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Pin,
  Send,
  Share2,
  ThumbsUp,
  Trash2,
  Users,
} from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import useDismiss from '../../hooks/useDismiss';
import {
  addCommentReply,
  addPostComment,
  createPost,
  deletePost,
  deletePostComment,
  hidePost,
  reactToPost,
  togglePinPost,
  togglePostCommentLike,
  toggleSavePost,
  updatePost,
  votePostPoll,
} from '../../store/slices/postsSlice';
import { addToast } from '../../store/slices/uiSlice';
import { REACTION_MAP, REACTIONS, resolveMediaUrl } from '../../utils/format';
import Avatar from '../common/Avatar';
import ModalDialog from '../common/ModalDialog';
import RichText from '../common/RichText';
import TimeAgo from '../common/TimeAgo';

export default function PostCard({
  post,
  pinned = false,
  onPostUpdated = null,
  onPostDeleted = null,
}) {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);

  const [menuOpen, setMenuOpen] = useState(false);
  const [dockOpen, setDockOpen] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(
    (post.comments?.length || 0) > 0 && (post.comments?.length || 0) <= 2
  );
  const [commentText, setCommentText] = useState('');
  const [replyingTo, setReplyingTo] = useState(null);
  const [replyText, setReplyText] = useState('');

  const [lightboxUrl, setLightboxUrl] = useState(null);
  const [reactionsOpen, setReactionsOpen] = useState(false);
  const [reactionTab, setReactionTab] = useState('all');
  const [shareOpen, setShareOpen] = useState(false);
  const [shareText, setShareText] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [editContent, setEditContent] = useState(post.content || '');
  const [editPrivacy, setEditPrivacy] = useState(post.privacy || 'public');

  const menuRef = useRef(null);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  useDismiss(menuRef, menuOpen, closeMenu);

  const isOwner = post.author?._id === user?._id;
  const isSaved = (user?.savedPosts || []).some((id) => String(id) === String(post._id));
  const isPinnedByMe = isOwner && String(user?.pinnedPost || '') === String(post._id);

  const myReaction = post.reactions?.find(
    (r) => (r.user?._id || r.user) === user?._id
  )?.type;

  const reactionCounts = {};
  for (const r of post.reactions || []) {
    reactionCounts[r.type] = (reactionCounts[r.type] || 0) + 1;
  }
  const topReactions = Object.entries(reactionCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([type]) => REACTION_MAP[type])
    .filter(Boolean);

  const totalReactions = post.reactions?.length || 0;
  const totalComments =
    (post.comments?.length || 0) +
    (post.comments?.reduce((sum, c) => sum + (c.replies?.length || 0), 0) || 0);

  const handleReact = async (type) => {
    setDockOpen(false);
    const res = await dispatch(reactToPost({ postId: post._id, type }));
    if (reactToPost.fulfilled.match(res)) onPostUpdated?.(res.payload);
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    const res = await dispatch(addPostComment({ postId: post._id, text: commentText.trim() }));
    if (addPostComment.fulfilled.match(res)) {
      setCommentText('');
      setCommentsOpen(true);
      onPostUpdated?.(res.payload);
    }
  };

  const handleAddReply = async (e, commentId) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    const res = await dispatch(
      addCommentReply({ postId: post._id, commentId, text: replyText.trim() })
    );
    if (addCommentReply.fulfilled.match(res)) {
      setReplyText('');
      setReplyingTo(null);
      onPostUpdated?.(res.payload);
    }
  };

  const handleShare = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('content', shareText.trim());
    formData.append('sharedPostId', post.sharedPost?._id || post._id);
    const res = await dispatch(createPost(formData));
    if (createPost.fulfilled.match(res)) {
      setShareOpen(false);
      setShareText('');
      dispatch(addToast('Shared to your feed', 'success'));
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    const res = await dispatch(
      updatePost({ postId: post._id, payload: { content: editContent, privacy: editPrivacy } })
    );
    if (updatePost.fulfilled.match(res)) {
      onPostUpdated?.(res.payload);
      setEditOpen(false);
      dispatch(addToast('Post updated', 'success'));
    }
  };

  const handleDelete = async () => {
    setMenuOpen(false);
    const res = await dispatch(deletePost(post._id));
    if (deletePost.fulfilled.match(res)) {
      onPostDeleted?.(post._id);
      dispatch(addToast('Post removed'));
    }
  };

  const PrivacyIcon = post.privacy === 'public' ? Globe2 : post.privacy === 'friends' ? Users : Lock;
  const totalPollVotes =
    post.poll?.options?.reduce((sum, opt) => sum + (opt.votes?.length || 0), 0) || 0;

  const filteredReactors = (post.reactions || []).filter(
    (r) => reactionTab === 'all' || r.type === reactionTab
  );

  return (
    <article className="animate-fade-up rounded-2xl border border-line bg-card shadow-xs">
      {pinned && (
        <div className="flex items-center gap-1.5 border-b border-line px-4 py-2 text-[11px] font-semibold text-accent">
          <Pin className="h-3 w-3" /> Pinned post
        </div>
      )}

      {/* Header */}
      <div className="flex items-start justify-between gap-3 px-4 pt-4">
        <div className="flex min-w-0 items-start gap-3">
          <Link to={`/profile/${post.author?.username}`}>
            <Avatar user={post.author} size="md" />
          </Link>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm">
              <Link
                to={`/profile/${post.author?.username}`}
                className="font-semibold text-ink hover:underline"
              >
                {post.author?.name}
              </Link>
              {post.author?.isVerified && (
                <BadgeCheck className="h-4 w-4 text-accent" aria-label="Verified account" />
              )}
              {post.feeling && (
                <span className="text-xs text-muted">is feeling {post.feeling.toLowerCase()}</span>
              )}
              {post.group && (
                <span className="text-xs text-muted">
                  in{' '}
                  <Link
                    to={`/groups/${post.group.slug}`}
                    className="font-medium text-ink hover:underline"
                  >
                    {post.group.name}
                  </Link>
                </span>
              )}
            </div>

            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted">
              <TimeAgo date={post.createdAt} />
              <span>·</span>
              <PrivacyIcon className="h-3 w-3" aria-label={`Audience: ${post.privacy}`} />
              {post.location && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-0.5">
                    <MapPin className="h-3 w-3" /> {post.location}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Post Menu */}
        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Post options"
            aria-expanded={menuOpen}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted transition hover:bg-subtle hover:text-ink"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="animate-fade-up absolute top-9 right-0 z-20 w-48 rounded-2xl border border-line bg-card p-1.5 text-xs shadow-lg"
            >
              <button
                type="button"
                role="menuitem"
                onClick={async () => {
                  setMenuOpen(false);
                  const res = await dispatch(toggleSavePost(post._id));
                  if (toggleSavePost.fulfilled.match(res)) {
                    dispatch(addToast(res.payload.saved ? 'Saved to bookmarks' : 'Removed from saved'));
                  }
                }}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-ink hover:bg-subtle"
              >
                <Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-current text-accent' : ''}`} />
                {isSaved ? 'Remove bookmark' : 'Save post'}
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  navigator.clipboard?.writeText(`${window.location.origin}/?post=${post._id}`);
                  dispatch(addToast('Post link copied'));
                }}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-ink hover:bg-subtle"
              >
                <Link2 className="h-3.5 w-3.5" /> Copy link
              </button>

              {isOwner ? (
                <>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={async () => {
                      setMenuOpen(false);
                      const res = await dispatch(togglePinPost(post._id));
                      if (togglePinPost.fulfilled.match(res)) {
                        dispatch(
                          addToast(
                            res.payload.pinned ? 'Pinned to your profile' : 'Unpinned from profile',
                            'success'
                          )
                        );
                      }
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-ink hover:bg-subtle"
                  >
                    <Pin className="h-3.5 w-3.5" />
                    {isPinnedByMe ? 'Unpin from profile' : 'Pin to profile'}
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      setEditContent(post.content || '');
                      setEditPrivacy(post.privacy || 'public');
                      setEditOpen(true);
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-ink hover:bg-subtle"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit post
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleDelete}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-danger hover:bg-danger-soft"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete post
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  role="menuitem"
                  onClick={async () => {
                    setMenuOpen(false);
                    const res = await dispatch(hidePost(post._id));
                    if (hidePost.fulfilled.match(res)) {
                      onPostDeleted?.(post._id);
                      dispatch(addToast('Post hidden from your feed'));
                    }
                  }}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-secondary hover:bg-subtle"
                >
                  <EyeOff className="h-3.5 w-3.5" /> Hide post
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Post Copy with live #hashtags, @mentions, and URLs */}
      {post.content && (
        <RichText
          text={post.content}
          className="px-4 pt-3 text-[15px] leading-relaxed text-ink"
        />
      )}

      {/* Embedded Poll */}
      {post.poll?.options?.length > 0 && (
        <div className="mx-4 mt-3 space-y-2 rounded-2xl border border-line bg-canvas p-3.5">
          <p className="text-sm font-semibold text-ink">{post.poll.question}</p>
          <div className="space-y-1.5">
            {post.poll.options.map((opt) => {
              const votes = opt.votes?.length || 0;
              const pct = totalPollVotes > 0 ? Math.round((votes / totalPollVotes) * 100) : 0;
              const votedByMe = opt.votes?.some((id) => String(id) === String(user?._id));
              return (
                <button
                  key={opt._id}
                  type="button"
                  onClick={async () => {
                    const res = await dispatch(
                      votePostPoll({ postId: post._id, optionId: opt._id })
                    );
                    if (votePostPoll.fulfilled.match(res)) onPostUpdated?.(res.payload);
                  }}
                  className={`relative flex w-full items-center justify-between overflow-hidden rounded-xl border px-3.5 py-2 text-left text-xs transition ${
                    votedByMe
                      ? 'border-accent bg-card font-semibold text-ink'
                      : 'border-line bg-card text-secondary hover:border-line-strong'
                  }`}
                >
                  <span
                    className={`pointer-events-none absolute inset-y-0 left-0 transition-all duration-300 ${
                      votedByMe ? 'bg-accent/18' : 'bg-subtle'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                  <span className="relative z-10">{opt.label}</span>
                  <span className="relative z-10 font-mono text-[11px] text-muted">{pct}%</span>
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-muted">
            {totalPollVotes} {totalPollVotes === 1 ? 'vote' : 'votes'}
          </p>
        </div>
      )}

      {/* Media Gallery */}
      {post.media?.length > 0 && (
        <div
          className={`mt-3 grid gap-1 overflow-hidden ${
            post.media.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
          }`}
        >
          {post.media.map((m, i) => {
            const src = resolveMediaUrl(m.url);
            return m.type === 'video' ? (
              <video
                key={i}
                src={src}
                controls
                className="max-h-[460px] w-full bg-black object-contain"
              />
            ) : (
              <button
                key={i}
                type="button"
                onClick={() => setLightboxUrl(src)}
                className="group relative block overflow-hidden bg-subtle"
              >
                <img
                  src={src}
                  alt="Post attachment"
                  loading="lazy"
                  className={`w-full object-cover transition duration-300 group-hover:scale-[1.01] ${
                    post.media.length === 1 ? 'max-h-[460px]' : 'aspect-[4/3]'
                  }`}
                />
              </button>
            );
          })}
        </div>
      )}

      {/* Shared Post Embed */}
      {post.sharedPost && (
        <div className="mx-4 mt-3 overflow-hidden rounded-2xl border border-line bg-canvas p-3.5">
          <div className="flex items-center gap-2">
            <Avatar user={post.sharedPost.author} size="xs" />
            <div className="text-xs">
              <Link
                to={`/profile/${post.sharedPost.author?.username}`}
                className="font-semibold text-ink hover:underline"
              >
                {post.sharedPost.author?.name}
              </Link>
              <TimeAgo date={post.sharedPost.createdAt} className="ml-1.5 text-muted" />
            </div>
          </div>
          {post.sharedPost.content && (
            <RichText text={post.sharedPost.content} className="mt-2 text-sm text-secondary" />
          )}
          {post.sharedPost.media?.[0] && (
            <img
              src={resolveMediaUrl(post.sharedPost.media[0].url)}
              alt=""
              className="mt-2.5 max-h-60 w-full rounded-xl object-cover"
            />
          )}
        </div>
      )}

      {/* Reaction & Comment Summary */}
      {(totalReactions > 0 || totalComments > 0 || post.shareCount > 0) && (
        <div className="flex items-center justify-between px-4 pt-3 text-xs text-muted">
          <button
            type="button"
            disabled={totalReactions === 0}
            onClick={() => {
              setReactionTab('all');
              setReactionsOpen(true);
            }}
            className="flex items-center gap-1.5 hover:text-ink hover:underline disabled:no-underline"
          >
            {topReactions.length > 0 && (
              <span className="flex -space-x-1">
                {topReactions.map((r) => (
                  <span
                    key={r.type}
                    className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-subtle text-xs ring-1 ring-card"
                  >
                    {r.emoji}
                  </span>
                ))}
              </span>
            )}
            {totalReactions > 0 && <span>{totalReactions}</span>}
          </button>

          <div className="flex items-center gap-3">
            {totalComments > 0 && (
              <button
                type="button"
                onClick={() => setCommentsOpen((v) => !v)}
                className="hover:underline"
              >
                {totalComments} {totalComments === 1 ? 'comment' : 'comments'}
              </button>
            )}
            {post.shareCount > 0 && (
              <span>
                {post.shareCount} {post.shareCount === 1 ? 'share' : 'shares'}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Action Bar with 6-Reaction Floating Dock */}
      <div className="mx-4 mt-2.5 flex items-center justify-between border-t border-line py-1.5">
        <div
          className="relative flex-1"
          onMouseEnter={() => setDockOpen(true)}
          onMouseLeave={() => setDockOpen(false)}
        >
          {dockOpen && (
            <div className="animate-fade-up absolute bottom-full left-0 z-20 mb-1 flex items-center gap-1 rounded-full border border-line bg-card px-2 py-1.5 shadow-lg">
              {REACTIONS.map((r) => (
                <button
                  key={r.type}
                  type="button"
                  title={r.label}
                  onClick={() => handleReact(r.type)}
                  className={`flex h-9 w-9 items-center justify-center rounded-full text-lg transition hover:-translate-y-1 hover:scale-125 ${
                    myReaction === r.type ? 'bg-accent-soft' : ''
                  }`}
                >
                  {r.emoji}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => handleReact(myReaction || 'like')}
            onContextMenu={(e) => {
              e.preventDefault();
              setDockOpen((v) => !v);
            }}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition hover:bg-subtle"
            style={myReaction ? { color: REACTION_MAP[myReaction]?.color } : undefined}
          >
            {myReaction ? (
              <>
                <span className="text-sm">{REACTION_MAP[myReaction]?.emoji}</span>
                <span>{REACTION_MAP[myReaction]?.label}</span>
              </>
            ) : (
              <>
                <ThumbsUp className="h-4 w-4 text-secondary" />
                <span className="text-secondary">React</span>
              </>
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setCommentsOpen((v) => !v)}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold text-secondary transition hover:bg-subtle hover:text-ink"
        >
          <MessageCircle className="h-4 w-4" />
          Comment
        </button>

        <button
          type="button"
          onClick={() => setShareOpen(true)}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold text-secondary transition hover:bg-subtle hover:text-ink"
        >
          <Share2 className="h-4 w-4" />
          Share
        </button>
      </div>

      {/* Comments & Replies Drawer */}
      {commentsOpen && (
        <div className="space-y-3 border-t border-line bg-canvas/55 px-4 py-3.5">
          {post.comments?.map((comment) => {
            const likedByMe = comment.likes?.some((id) => String(id) === String(user?._id));
            const canDeleteComment =
              comment.author?._id === user?._id || post.author?._id === user?._id;
            return (
              <div key={comment._id} className="space-y-2">
                <div className="flex items-start gap-2.5">
                  <Link to={`/profile/${comment.author?.username}`}>
                    <Avatar user={comment.author} size="xs" />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <div className="inline-block max-w-full rounded-2xl border border-line bg-card px-3.5 py-2">
                      <Link
                        to={`/profile/${comment.author?.username}`}
                        className="text-xs font-semibold text-ink hover:underline"
                      >
                        {comment.author?.name}
                      </Link>
                      <RichText text={comment.text} className="mt-0.5 text-sm leading-snug text-secondary" clamp={220} />
                    </div>

                    <div className="mt-1 flex items-center gap-3 px-2 text-[11px] font-medium text-muted">
                      <TimeAgo date={comment.createdAt} />
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await dispatch(
                            togglePostCommentLike({ postId: post._id, commentId: comment._id })
                          );
                          if (togglePostCommentLike.fulfilled.match(res)) onPostUpdated?.(res.payload);
                        }}
                        className={`inline-flex items-center gap-1 hover:text-ink ${
                          likedByMe ? 'text-danger' : ''
                        }`}
                      >
                        <Heart className={`h-3 w-3 ${likedByMe ? 'fill-current' : ''}`} />
                        {comment.likes?.length > 0 ? comment.likes.length : 'Like'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setReplyingTo((prev) => (prev === comment._id ? null : comment._id))
                        }
                        className="hover:text-ink"
                      >
                        Reply
                      </button>
                      {canDeleteComment && (
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await dispatch(
                              deletePostComment({ postId: post._id, commentId: comment._id })
                            );
                            if (deletePostComment.fulfilled.match(res)) onPostUpdated?.(res.payload);
                          }}
                          className="hover:text-danger"
                        >
                          Delete
                        </button>
                      )}
                    </div>

                    {comment.replies?.length > 0 && (
                      <div className="mt-2 space-y-2 border-l-2 border-line pl-3">
                        {comment.replies.map((rep) => (
                          <div key={rep._id} className="flex items-start gap-2">
                            <Avatar user={rep.author} size="xs" />
                            <div className="rounded-2xl border border-line bg-card px-3 py-1.5">
                              <Link
                                to={`/profile/${rep.author?.username}`}
                                className="text-xs font-semibold text-ink hover:underline"
                              >
                                {rep.author?.name}
                              </Link>
                              <RichText text={rep.text} className="text-xs leading-snug text-secondary" clamp={200} />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {replyingTo === comment._id && (
                      <form
                        onSubmit={(e) => handleAddReply(e, comment._id)}
                        className="mt-2 flex items-center gap-2"
                      >
                        <input
                          type="text"
                          autoFocus
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder={`Reply to ${comment.author?.name?.split(' ')[0]}...`}
                          className="flex-1 rounded-full border border-line bg-card px-3.5 py-1.5 text-xs text-ink placeholder:text-muted focus:border-accent focus:outline-none"
                        />
                        <button
                          type="submit"
                          aria-label="Send reply"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-accent text-accent-ink"
                        >
                          <Send className="h-3.5 w-3.5" />
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          <form onSubmit={handleAddComment} className="flex items-center gap-2 pt-1">
            <Avatar user={user} size="xs" />
            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Write a thoughtful comment..."
              className="flex-1 rounded-full border border-line bg-card px-3.5 py-2 text-xs text-ink placeholder:text-muted focus:border-accent focus:outline-none"
            />
            <button
              type="submit"
              disabled={!commentText.trim()}
              aria-label="Post comment"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-ink text-card transition hover:opacity-90 disabled:opacity-35"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* Who Reacted Dialog */}
      <ModalDialog
        open={reactionsOpen}
        onClose={() => setReactionsOpen(false)}
        title={`Reactions (${totalReactions})`}
      >
        <div className="space-y-3 p-4">
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
            <button
              type="button"
              onClick={() => setReactionTab('all')}
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                reactionTab === 'all' ? 'bg-ink text-card' : 'bg-subtle text-secondary'
              }`}
            >
              All ({totalReactions})
            </button>
            {REACTIONS.filter((r) => reactionCounts[r.type]).map((r) => (
              <button
                key={r.type}
                type="button"
                onClick={() => setReactionTab(r.type)}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                  reactionTab === r.type ? 'bg-ink text-card' : 'bg-subtle text-secondary'
                }`}
              >
                <span>{r.emoji}</span>
                <span>{reactionCounts[r.type]}</span>
              </button>
            ))}
          </div>

          <ul className="max-h-72 space-y-1 overflow-y-auto">
            {filteredReactors.map((r, idx) => (
              <li key={r.user?._id || idx}>
                <Link
                  to={r.user?.username ? `/profile/${r.user.username}` : '#'}
                  onClick={() => setReactionsOpen(false)}
                  className="flex items-center justify-between rounded-xl px-2.5 py-2 hover:bg-subtle"
                >
                  <span className="flex items-center gap-2.5">
                    <Avatar user={r.user} size="sm" />
                    <span className="text-sm font-medium text-ink">{r.user?.name || 'Member'}</span>
                  </span>
                  <span className="text-base">{REACTION_MAP[r.type]?.emoji}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </ModalDialog>

      {/* Photo Lightbox Dialog */}
      <ModalDialog
        open={Boolean(lightboxUrl)}
        onClose={() => setLightboxUrl(null)}
        title="Photo view"
        size="lg"
      >
        {lightboxUrl && (
          <div className="bg-black/95 p-2">
            <img
              src={lightboxUrl}
              alt="Expanded attachment"
              className="mx-auto max-h-[75dvh] rounded-lg object-contain"
            />
          </div>
        )}
      </ModalDialog>

      {/* Share / Repost Dialog */}
      <ModalDialog open={shareOpen} onClose={() => setShareOpen(false)} title="Share post">
        <form onSubmit={handleShare} className="space-y-4 p-5">
          <textarea
            rows={3}
            value={shareText}
            onChange={(e) => setShareText(e.target.value)}
            placeholder="Say something about this post (optional)..."
            className="w-full resize-none rounded-xl border border-line bg-canvas p-3 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none"
          />
          <div className="rounded-xl border border-line bg-subtle p-3 text-xs text-secondary">
            <p className="font-semibold text-ink">{post.author?.name}</p>
            <p className="mt-1 line-clamp-3">{post.content || 'Shared media post'}</p>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShareOpen(false)}
              className="rounded-xl border border-line px-4 py-2 text-xs font-semibold text-secondary hover:bg-subtle"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-accent px-5 py-2 text-xs font-semibold text-accent-ink hover:bg-accent-hover"
            >
              Share now
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Edit Post Dialog */}
      <ModalDialog open={editOpen} onClose={() => setEditOpen(false)} title="Edit post">
        <form onSubmit={handleSaveEdit} className="space-y-4 p-5">
          <textarea
            rows={4}
            value={editContent}
            onChange={(e) => setEditContent(e.target.value)}
            className="w-full resize-none rounded-xl border border-line bg-canvas p-3 text-sm text-ink focus:border-accent focus:outline-none"
          />
          <div className="flex items-center justify-between">
            <select
              aria-label="Edit post audience"
              value={editPrivacy}
              onChange={(e) => setEditPrivacy(e.target.value)}
              className="rounded-xl border border-line bg-subtle px-3 py-2 text-xs font-medium text-ink"
            >
              <option value="public">Public</option>
              <option value="friends">Friends</option>
              <option value="only_me">Only me</option>
            </select>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="rounded-xl border border-line px-4 py-2 text-xs font-semibold text-secondary hover:bg-subtle"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-ink px-5 py-2 text-xs font-semibold text-card"
              >
                Save changes
              </button>
            </div>
          </div>
        </form>
      </ModalDialog>
    </article>
  );
}
