import {
  BadgeCheck,
  Briefcase,
  Cake,
  Calendar,
  Camera,
  Check,
  Globe,
  GraduationCap,
  Heart,
  Home,
  MapPin,
  MessageCircle,
  Pencil,
  UserCheck,
  UserMinus,
  UserPlus,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Avatar from '../components/common/Avatar';
import PostCard from '../components/feed/PostCard';
import PostComposer from '../components/feed/PostComposer';
import EditProfileModal from '../components/profile/EditProfileModal';
import useLivePostList from '../hooks/useLivePostList';
import api from '../services/api';
import { uploadUserMedia } from '../store/slices/authSlice';
import { startConversation } from '../store/slices/chatSlice';
import {
  acceptFriendRequest,
  cancelFriendRequest,
  declineFriendRequest,
  sendFriendRequest,
  unfriendUser,
} from '../store/slices/friendsSlice';
import { addToast } from '../store/slices/uiSlice';
import { formatBirthday, resolveMediaUrl } from '../utils/format';

export default function ProfilePage() {
  const { username } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const me = useSelector((state) => state.auth.user);

  const [data, setData] = useState(null);
  const [posts, setPosts] = useState([]);
  const [tab, setTab] = useState('posts');
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    try {
      const targetKey = username || me?.username;
      const { data: profileRes } = await api.get(`/users/${targetKey}`);
      setData(profileRes);
      const { data: postsRes } = await api.get(`/posts/user/${profileRes.profile._id}`);
      setPosts(postsRes.posts || []);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [username, me?.username]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  useLivePostList(setPosts, {
    acceptNew: (post) => post.author?._id === data?.profile?._id,
  });

  const handleUpload = async (type, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const res = await dispatch(uploadUserMedia({ type, file }));
    if (uploadUserMedia.fulfilled.match(res)) {
      dispatch(addToast(`${type === 'avatar' ? 'Profile photo' : 'Cover photo'} updated`, 'success'));
      loadProfile();
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <div className="h-64 animate-pulse rounded-3xl border border-line bg-card" />
        <div className="h-44 animate-pulse rounded-2xl border border-line bg-card" />
      </div>
    );
  }

  if (!data?.profile) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-line bg-card p-10 text-center">
        <h1 className="font-display text-lg font-bold text-ink">Profile not found</h1>
        <Link to="/" className="mt-3 inline-block text-sm font-medium text-accent hover:underline">
          Return to feed
        </Link>
      </div>
    );
  }

  const { profile, relationshipStatus, mutualFriendsCount, postsCount, photos } = data;
  const isSelf = relationshipStatus === 'self';
  const pinnedId = isSelf ? me?.pinnedPost : profile.pinnedPost;
  const orderedPosts = pinnedId
    ? [
        ...posts.filter((p) => String(p._id) === String(pinnedId)),
        ...posts.filter((p) => String(p._id) !== String(pinnedId)),
      ]
    : posts;

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* Cover + Profile Header Card */}
      <section className="overflow-hidden rounded-3xl border border-line bg-card shadow-xs">
        <div
          className="relative h-48 bg-subtle sm:h-64"
          style={
            profile.coverPhoto
              ? {
                  backgroundImage: `url("${resolveMediaUrl(profile.coverPhoto)}")`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }
              : {
                  background:
                    'linear-gradient(135deg, var(--alap-subtle) 0%, var(--alap-accent-soft) 100%)',
                }
          }
        >
          {isSelf && (
            <label className="absolute right-4 bottom-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-black/60 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-xs transition hover:bg-black/80">
              <Camera className="h-3.5 w-3.5" />
              Edit cover
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleUpload('cover', e)}
                className="sr-only"
              />
            </label>
          )}
        </div>

        <div className="px-6 pb-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="-mt-12 flex items-end gap-4 sm:-mt-16">
              <div className="relative">
                <Avatar
                  user={profile}
                  size="xl"
                  className="rounded-full ring-4 ring-card"
                />
                {isSelf && (
                  <label
                    title="Change profile photo"
                    className="absolute right-0 bottom-0 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-line bg-card text-ink shadow-xs transition hover:bg-subtle"
                  >
                    <Camera className="h-4 w-4" />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleUpload('avatar', e)}
                      className="sr-only"
                    />
                  </label>
                )}
              </div>

              <div className="pb-1">
                <div className="flex items-center gap-1.5">
                  <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
                    {profile.name}
                  </h1>
                  {profile.isVerified && <BadgeCheck className="h-5 w-5 text-accent" />}
                </div>
                <p className="text-xs text-muted">
                  @{profile.username} · {profile.friends?.length || 0} friends · {postsCount} posts
                  {!isSelf && mutualFriendsCount > 0 && ` · ${mutualFriendsCount} mutual`}
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              {isSelf ? (
                <button
                  type="button"
                  onClick={() => setEditOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-subtle px-4 py-2 text-xs font-semibold text-ink transition hover:bg-hover"
                >
                  <Pencil className="h-3.5 w-3.5" /> Edit profile
                </button>
              ) : (
                <>
                  {relationshipStatus === 'none' && (
                    <button
                      type="button"
                      onClick={async () => {
                        await dispatch(sendFriendRequest(profile._id));
                        dispatch(addToast('Friend request sent', 'success'));
                        loadProfile();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-ink hover:bg-accent-hover"
                    >
                      <UserPlus className="h-3.5 w-3.5" /> Add friend
                    </button>
                  )}

                  {relationshipStatus === 'request_sent' && (
                    <button
                      type="button"
                      onClick={async () => {
                        await dispatch(cancelFriendRequest(profile._id));
                        loadProfile();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-subtle px-4 py-2 text-xs font-semibold text-secondary hover:bg-hover"
                    >
                      <X className="h-3.5 w-3.5" /> Cancel request
                    </button>
                  )}

                  {relationshipStatus === 'request_received' && (
                    <>
                      <button
                        type="button"
                        onClick={async () => {
                          await dispatch(acceptFriendRequest(profile._id));
                          dispatch(addToast(`Now friends with ${profile.name}`, 'success'));
                          loadProfile();
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-ink hover:bg-accent-hover"
                      >
                        <Check className="h-3.5 w-3.5" /> Confirm
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await dispatch(declineFriendRequest(profile._id));
                          loadProfile();
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-subtle px-3.5 py-2 text-xs font-semibold text-secondary"
                      >
                        Decline
                      </button>
                    </>
                  )}

                  {relationshipStatus === 'friends' && (
                    <button
                      type="button"
                      onClick={async () => {
                        await dispatch(unfriendUser(profile._id));
                        dispatch(addToast(`Removed ${profile.name} from friends`));
                        loadProfile();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-subtle px-4 py-2 text-xs font-semibold text-ink hover:bg-danger-soft hover:text-danger"
                    >
                      <UserCheck className="h-3.5 w-3.5" /> Friends
                      <UserMinus className="ml-1 h-3 w-3 opacity-60" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={async () => {
                      await dispatch(startConversation(profile._id));
                      navigate('/messages');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-card hover:opacity-90"
                  >
                    <MessageCircle className="h-3.5 w-3.5" /> Message
                  </button>
                </>
              )}
            </div>
          </div>

          {profile.bio && (
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-secondary">{profile.bio}</p>
          )}

          {/* Profile Tabs */}
          <div className="mt-5 flex gap-1 border-t border-line pt-3">
            {[
              ['posts', 'Posts'],
              ['about', 'About'],
              ['friends', `Friends (${profile.friends?.length || 0})`],
              ['photos', `Photos (${photos?.length || 0})`],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  tab === id
                    ? 'bg-ink text-card'
                    : 'text-secondary hover:bg-subtle hover:text-ink'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Tab Body */}
      {tab === 'posts' && (
        <div className="grid gap-5 lg:grid-cols-[280px_1fr]">
          {/* Intro Card */}
          <aside className="h-fit space-y-3 rounded-2xl border border-line bg-card p-4 text-xs text-secondary">
            <h2 className="text-xs font-semibold tracking-wider text-muted uppercase">Intro</h2>
            {profile.work && (
              <p className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 shrink-0 text-muted" /> {profile.work}
              </p>
            )}
            {profile.education && (
              <p className="flex items-center gap-2">
                <GraduationCap className="h-4 w-4 shrink-0 text-muted" /> {profile.education}
              </p>
            )}
            {profile.location && (
              <p className="flex items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-muted" /> Lives in {profile.location}
              </p>
            )}
            {profile.hometown && (
              <p className="flex items-center gap-2">
                <Home className="h-4 w-4 shrink-0 text-muted" /> From {profile.hometown}
              </p>
            )}
            {profile.relationship && (
              <p className="flex items-center gap-2">
                <Heart className="h-4 w-4 shrink-0 text-muted" /> {profile.relationship}
              </p>
            )}
            {profile.website && (
              <a
                href={profile.website}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 text-accent hover:underline"
              >
                <Globe className="h-4 w-4 shrink-0" /> {profile.website}
              </a>
            )}
            {profile.birthday && (
              <p className="flex items-center gap-2">
                <Cake className="h-4 w-4 shrink-0 text-muted" /> Birthday{' '}
                {formatBirthday(profile.birthday)}
              </p>
            )}
            <p className="flex items-center gap-2 text-muted">
              <Calendar className="h-4 w-4 shrink-0" /> Joined{' '}
              {new Date(profile.createdAt).toLocaleDateString(undefined, {
                month: 'long',
                year: 'numeric',
              })}
            </p>
          </aside>

          {/* Timeline */}
          <div className="space-y-4">
            {isSelf && (
              <PostComposer
                onCreated={(created) => setPosts((prev) => [created, ...prev])}
              />
            )}
            {posts.length === 0 ? (
              <div className="rounded-2xl border border-line bg-card p-8 text-center text-sm text-muted">
                No posts shared yet.
              </div>
            ) : (
              orderedPosts.map((post) => (
                <PostCard
                  key={post._id}
                  post={post}
                  pinned={String(post._id) === String(pinnedId)}
                  onPostUpdated={(updated) =>
                    setPosts((prev) => prev.map((p) => (p._id === updated._id ? updated : p)))
                  }
                  onPostDeleted={(pid) => setPosts((prev) => prev.filter((p) => p._id !== pid))}
                />
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'about' && (
        <section className="grid gap-4 rounded-2xl border border-line bg-card p-6 sm:grid-cols-2">
          {[
            ['Bio', profile.bio || 'No bio added yet'],
            ['Work', profile.work || 'Not specified'],
            ['Education', profile.education || 'Not specified'],
            ['Current city', profile.location || 'Not specified'],
            ['Hometown', profile.hometown || 'Not specified'],
            ['Relationship', profile.relationship || 'Not specified'],
            ['Website', profile.website || 'Not specified'],
            ['Email verification', profile.isVerified ? 'Verified account' : 'Unverified'],
          ].map(([label, val]) => (
            <div key={label} className="rounded-xl border border-line bg-canvas p-4">
              <p className="text-[11px] font-semibold tracking-wider text-muted uppercase">
                {label}
              </p>
              <p className="mt-1 text-sm text-ink">{val}</p>
            </div>
          ))}
        </section>
      )}

      {tab === 'friends' && (
        <section className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
          {(profile.friends || []).length === 0 ? (
            <div className="col-span-full rounded-2xl border border-line bg-card p-8 text-center text-sm text-muted">
              No friends listed yet.
            </div>
          ) : (
            profile.friends.map((f) => (
              <Link
                key={f._id}
                to={`/profile/${f.username}`}
                className="flex items-center gap-3 rounded-2xl border border-line bg-card p-3.5 transition hover:border-line-strong hover:bg-subtle"
              >
                <Avatar user={f} size="md" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">{f.name}</p>
                  <p className="truncate text-xs text-muted">{f.location || `@${f.username}`}</p>
                </div>
              </Link>
            ))
          )}
        </section>
      )}

      {tab === 'photos' && (
        <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
          {photos.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-line bg-card p-8 text-center text-sm text-muted">
              No photos yet.
            </div>
          ) : (
            photos.map((photo, idx) => (
              <img
                key={idx}
                src={resolveMediaUrl(photo.url)}
                alt=""
                loading="lazy"
                className="aspect-square w-full rounded-2xl border border-line object-cover"
              />
            ))
          )}
        </section>
      )}

      <EditProfileModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        user={me}
        onSaved={(updated) => {
          if (updated.username !== profile.username) {
            navigate(`/profile/${updated.username}`, { replace: true });
          } else {
            loadProfile();
          }
        }}
      />
    </div>
  );
}
