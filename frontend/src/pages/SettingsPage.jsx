import {
  AlertTriangle,
  BadgeCheck,
  Ban,
  Bell,
  Download,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Monitor,
  Moon,
  Palette,
  Shield,
  Sun,
  User as UserIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import Avatar from '../components/common/Avatar';
import ModalDialog from '../components/common/ModalDialog';
import api from '../services/api';
import {
  clearSession,
  logoutUser,
  setAuthUser,
  updateUserProfile,
  updateUserSettings,
} from '../store/slices/authSlice';
import { addToast } from '../store/slices/uiSlice';
import {
  ACCENT_PALETTES,
  applyAccentPalette,
  applyColorScheme,
  getStoredAccent,
  getStoredScheme,
  getSystemScheme,
} from '../utils/theme';

const SECTIONS = [
  { id: 'account', label: 'Account', icon: UserIcon },
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'privacy', label: 'Privacy', icon: Shield },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'blocking', label: 'Blocking', icon: Ban },
  { id: 'security', label: 'Security', icon: Lock },
];

function ToggleRow({ label, description, checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-line bg-canvas/70 px-4 py-3 transition hover:border-line-strong">
      <div>
        <p className="text-sm font-medium text-ink">{label}</p>
        {description && <p className="text-xs text-muted">{description}</p>}
      </div>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 shrink-0 accent-accent"
      />
    </label>
  );
}

export default function SettingsPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);

  const [section, setSection] = useState('account');

  // Account
  const [name, setName] = useState(user?.name || '');
  const [username, setUsername] = useState(user?.username || '');
  const [savingAccount, setSavingAccount] = useState(false);
  const [exporting, setExporting] = useState(false);

  // Appearance & Preferences
  const [scheme, setScheme] = useState(getStoredScheme);
  const [systemScheme, setSystemScheme] = useState(getSystemScheme);
  const [accent, setAccent] = useState(user?.preferences?.accentColor || getStoredAccent());
  const [density, setDensity] = useState(user?.preferences?.density || 'comfortable');
  const [autoplayVideos, setAutoplayVideos] = useState(user?.preferences?.autoplayVideos !== false);
  const [language, setLanguage] = useState(user?.preferences?.language || 'English');
  const [savingPrefs, setSavingPrefs] = useState(false);

  // Privacy
  const [privacy, setPrivacy] = useState({
    defaultPostAudience: user?.privacy?.defaultPostAudience || 'public',
    profileVisibility: user?.privacy?.profileVisibility || 'public',
    whoCanSendRequests: user?.privacy?.whoCanSendRequests || 'everyone',
    whoCanMessageMe: user?.privacy?.whoCanMessageMe || 'everyone',
    showOnlineStatus: user?.privacy?.showOnlineStatus !== false,
    showReadReceipts: user?.privacy?.showReadReceipts !== false,
    allowTagging: user?.privacy?.allowTagging !== false,
    searchableByEmail: user?.privacy?.searchableByEmail !== false,
  });
  const [savingPrivacy, setSavingPrivacy] = useState(false);

  // Notifications
  const [notifPrefs, setNotifPrefs] = useState({
    reactions: user?.notificationSettings?.reactions !== false,
    comments: user?.notificationSettings?.comments !== false,
    friendRequests: user?.notificationSettings?.friendRequests !== false,
    followers: user?.notificationSettings?.followers !== false,
    mentions: user?.notificationSettings?.mentions !== false,
    events: user?.notificationSettings?.events !== false,
    emailDigest: Boolean(user?.notificationSettings?.emailDigest),
  });
  const [savingNotifs, setSavingNotifs] = useState(false);

  // Blocking
  const [blockedUsers, setBlockedUsers] = useState([]);
  const [blockSearch, setBlockSearch] = useState('');
  const [blockCandidates, setBlockCandidates] = useState([]);

  // Security & Danger Zone
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return undefined;
    const onChange = () => setSystemScheme(mq.matches ? 'dark' : 'light');
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    if (section !== 'blocking') return;
    api
      .get('/users/blocked')
      .then((res) => setBlockedUsers(res.data.blockedUsers || []))
      .catch(() => {});
  }, [section]);

  useEffect(() => {
    if (section !== 'blocking' || blockSearch.trim().length < 2) {
      setBlockCandidates([]);
      return undefined;
    }
    const t = setTimeout(() => {
      api
        .get('/users/search', { params: { q: blockSearch.trim(), limit: 5 } })
        .then((res) => {
          const blockedIds = new Set(blockedUsers.map((u) => u._id));
          setBlockCandidates(
            (res.data.users || []).filter((u) => u._id !== user?._id && !blockedIds.has(u._id))
          );
        })
        .catch(() => {});
    }, 200);
    return () => clearTimeout(t);
  }, [section, blockSearch, blockedUsers, user?._id]);

  const handleSchemeChange = (next) => {
    const applied = applyColorScheme(next);
    setScheme(applied);
    dispatch(addToast(`Theme set to ${applied}`));
  };

  const handleAccentChange = async (key) => {
    setAccent(key);
    applyAccentPalette(key);
    await dispatch(
      updateUserSettings({
        preferences: { accentColor: key, density, autoplayVideos, language },
      })
    );
    dispatch(addToast(`Accent set to ${ACCENT_PALETTES[key].label}`, 'success'));
  };

  const handleSaveAccount = async (e) => {
    e.preventDefault();
    setSavingAccount(true);
    const res = await dispatch(updateUserProfile({ name, username }));
    setSavingAccount(false);
    if (updateUserProfile.fulfilled.match(res)) {
      dispatch(addToast('Account details updated', 'success'));
    } else {
      dispatch(addToast(res.payload || 'Update failed', 'error'));
    }
  };

  const handleExportData = async () => {
    setExporting(true);
    try {
      const { data } = await api.get('/users/export');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `alap-data-${user?.username || 'export'}.json`;
      a.click();
      URL.revokeObjectURL(url);
      dispatch(addToast('Your Alap data archive has been downloaded', 'success'));
    } catch {
      dispatch(addToast('Could not export data right now', 'error'));
    } finally {
      setExporting(false);
    }
  };

  const handleSavePreferences = async (e) => {
    e.preventDefault();
    setSavingPrefs(true);
    const res = await dispatch(
      updateUserSettings({
        preferences: { accentColor: accent, density, autoplayVideos, language },
      })
    );
    setSavingPrefs(false);
    if (updateUserSettings.fulfilled.match(res)) {
      dispatch(addToast('Display preferences saved', 'success'));
    }
  };

  const handleSavePrivacy = async (e) => {
    e.preventDefault();
    setSavingPrivacy(true);
    const res = await dispatch(updateUserSettings(privacy));
    setSavingPrivacy(false);
    if (updateUserSettings.fulfilled.match(res)) {
      dispatch(addToast('Privacy settings updated', 'success'));
    } else {
      dispatch(addToast(res.payload || 'Update failed', 'error'));
    }
  };

  const handleSaveNotifications = async (e) => {
    e.preventDefault();
    setSavingNotifs(true);
    const res = await dispatch(updateUserSettings({ notificationSettings: notifPrefs }));
    setSavingNotifs(false);
    if (updateUserSettings.fulfilled.match(res)) {
      dispatch(addToast('Notification preferences updated', 'success'));
    }
  };

  const handleBlock = async (target) => {
    const { data } = await api.post(`/users/${target._id}/block`);
    dispatch(setAuthUser(data.user));
    setBlockedUsers((prev) => [target, ...prev]);
    setBlockSearch('');
    setBlockCandidates([]);
    dispatch(addToast(`Blocked ${target.name}`));
  };

  const handleUnblock = async (target) => {
    const { data } = await api.delete(`/users/${target._id}/block`);
    dispatch(setAuthUser(data.user));
    setBlockedUsers((prev) => prev.filter((u) => u._id !== target._id));
    dispatch(addToast(`Unblocked ${target.name}`, 'success'));
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setSavingPw(true);
    try {
      await api.put('/users/password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      dispatch(addToast('Password updated successfully', 'success'));
    } catch (err) {
      dispatch(addToast(err.response?.data?.message || 'Password update failed', 'error'));
    } finally {
      setSavingPw(false);
    }
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    setDeleting(true);
    try {
      await api.delete('/users/account', { data: { password: deletePassword } });
      dispatch(clearSession());
      dispatch(addToast('Your account has been permanently deleted'));
      navigate('/register', { replace: true });
    } catch (err) {
      dispatch(addToast(err.response?.data?.message || 'Could not delete account', 'error'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">Settings</h1>
        <p className="text-xs text-muted">
          Manage your account, theme & accent palette, privacy, notifications, blocking, and security.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-[210px_1fr]">
        {/* Section Tabs */}
        <nav
          aria-label="Settings sections"
          className="no-scrollbar flex gap-1.5 overflow-x-auto md:flex-col"
        >
          {SECTIONS.map(({ id, label, icon: Icon }) => {
            const active = section === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSection(id)}
                className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                  active
                    ? 'bg-ink text-card shadow-xs'
                    : 'border border-line bg-card text-secondary hover:bg-subtle hover:text-ink md:border-transparent md:bg-transparent'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            );
          })}
        </nav>

        {/* Active Panel */}
        <div className="space-y-4">
          {section === 'account' && (
            <>
              <form
                onSubmit={handleSaveAccount}
                className="space-y-4 rounded-3xl border border-line bg-card p-6"
              >
                <h2 className="font-display text-base font-bold text-ink">Account identity</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label htmlFor="st-name" className="text-xs font-semibold text-secondary">
                      Full name
                    </label>
                    <input
                      id="st-name"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full rounded-xl border border-line bg-canvas px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="st-user" className="text-xs font-semibold text-secondary">
                      Username
                    </label>
                    <input
                      id="st-user"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full rounded-xl border border-line bg-canvas px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <p className="text-xs text-muted">Email: {user?.email}</p>
                  <button
                    type="submit"
                    disabled={savingAccount}
                    className="rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-card disabled:opacity-50"
                  >
                    {savingAccount ? 'Saving…' : 'Save changes'}
                  </button>
                </div>
              </form>

              <section className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-line bg-card p-6">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <h2 className="font-display text-base font-bold text-ink">Email verification</h2>
                    {user?.isVerified && <BadgeCheck className="h-4 w-4 text-accent" />}
                  </div>
                  <p className="text-xs text-muted">
                    {user?.isVerified
                      ? 'Your email is verified and your account displays the verified badge.'
                      : 'Verify your email to unlock the verified badge and recovery.'}
                  </p>
                </div>
                {user?.isVerified ? (
                  <span className="rounded-full bg-success-soft px-3 py-1 text-xs font-semibold text-success">
                    Verified
                  </span>
                ) : (
                  <Link
                    to="/verify-email"
                    className="rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-ink hover:bg-accent-hover"
                  >
                    Verify now
                  </Link>
                )}
              </section>

              <section className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-line bg-card p-6">
                <div className="space-y-0.5">
                  <h2 className="font-display text-base font-bold text-ink">
                    Download your information
                  </h2>
                  <p className="text-xs text-muted">
                    Export a portable JSON copy of your profile, posts, connections, and events.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={exporting}
                  onClick={handleExportData}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-subtle px-4 py-2 text-xs font-semibold text-ink hover:bg-hover disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  {exporting ? 'Preparing…' : 'Export JSON'}
                </button>
              </section>

              <section className="flex items-center justify-between rounded-3xl border border-line bg-card p-6">
                <div>
                  <h2 className="font-display text-base font-bold text-ink">Sign out</h2>
                  <p className="text-xs text-muted">End your active session on this device.</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await dispatch(logoutUser());
                    navigate('/login');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-line px-4 py-2 text-xs font-semibold text-danger hover:bg-danger-soft"
                >
                  <LogOut className="h-3.5 w-3.5" /> Sign out
                </button>
              </section>
            </>
          )}

          {section === 'appearance' && (
            <>
              <section className="space-y-4 rounded-3xl border border-line bg-card p-6">
                <div>
                  <h2 className="font-display text-base font-bold text-ink">Color scheme</h2>
                  <p className="text-xs text-muted">
                    Follow your system preference or pin light/dark mode.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2.5" role="radiogroup" aria-label="Color scheme">
                  {[
                    { id: 'system', label: 'System', sub: `Currently ${systemScheme}`, icon: Monitor },
                    { id: 'light', label: 'Light', sub: 'Warm alabaster', icon: Sun },
                    { id: 'dark', label: 'Dark', sub: 'Obsidian slate', icon: Moon },
                  ].map(({ id, label, sub, icon: Icon }) => {
                    const active = scheme === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => handleSchemeChange(id)}
                        className={`flex flex-col items-start gap-1 rounded-2xl border p-3.5 text-left transition ${
                          active
                            ? 'border-accent bg-accent-soft text-ink'
                            : 'border-line bg-canvas text-secondary hover:bg-subtle'
                        }`}
                      >
                        <Icon className={`h-4 w-4 ${active ? 'text-accent' : 'text-muted'}`} />
                        <span className="mt-1 text-xs font-semibold text-ink">{label}</span>
                        <span className="text-[11px] text-muted">{sub}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="space-y-4 rounded-3xl border border-line bg-card p-6">
                <div>
                  <h2 className="font-display text-base font-bold text-ink">Accent color</h2>
                  <p className="text-xs text-muted">
                    Personalize buttons, links, and active highlights across Alap.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
                  {Object.entries(ACCENT_PALETTES).map(([key, pal]) => {
                    const active = accent === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => handleAccentChange(key)}
                        className={`flex flex-col items-center gap-2 rounded-2xl border p-3 text-xs font-medium transition ${
                          active
                            ? 'border-accent bg-accent-soft text-ink'
                            : 'border-line bg-canvas text-secondary hover:bg-subtle'
                        }`}
                      >
                        <span
                          className="h-6 w-6 rounded-full ring-2 ring-card"
                          style={{ backgroundColor: pal.swatch }}
                        />
                        <span className="text-[11px]">{pal.label}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <form
                onSubmit={handleSavePreferences}
                className="space-y-4 rounded-3xl border border-line bg-card p-6"
              >
                <h2 className="font-display text-base font-bold text-ink">Display & media</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label htmlFor="pref-density" className="text-xs font-semibold text-secondary">
                      Interface density
                    </label>
                    <select
                      id="pref-density"
                      value={density}
                      onChange={(e) => setDensity(e.target.value)}
                      className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink"
                    >
                      <option value="comfortable">Comfortable (airy)</option>
                      <option value="compact">Compact</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="pref-lang" className="text-xs font-semibold text-secondary">
                      Language
                    </label>
                    <select
                      id="pref-lang"
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                      className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink"
                    >
                      <option value="English">English</option>
                      <option value="বাংলা (Bengali)">বাংলা (Bengali)</option>
                      <option value="Español">Español</option>
                      <option value="Français">Français</option>
                    </select>
                  </div>
                </div>

                <ToggleRow
                  label="Autoplay videos in feed"
                  description="Play video posts automatically when scrolling on Wi-Fi"
                  checked={autoplayVideos}
                  onChange={setAutoplayVideos}
                />

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingPrefs}
                    className="rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-card disabled:opacity-50"
                  >
                    {savingPrefs ? 'Saving…' : 'Save preferences'}
                  </button>
                </div>
              </form>
            </>
          )}

          {section === 'privacy' && (
            <form
              onSubmit={handleSavePrivacy}
              className="space-y-4 rounded-3xl border border-line bg-card p-6"
            >
              <div>
                <h2 className="font-display text-base font-bold text-ink">Privacy controls</h2>
                <p className="text-xs text-muted">
                  Decide who can see your posts, profile, and reach you directly.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label htmlFor="p-aud" className="text-xs font-semibold text-secondary">
                    Default post audience
                  </label>
                  <select
                    id="p-aud"
                    value={privacy.defaultPostAudience}
                    onChange={(e) =>
                      setPrivacy({ ...privacy, defaultPostAudience: e.target.value })
                    }
                    className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink"
                  >
                    <option value="public">Public</option>
                    <option value="friends">Friends only</option>
                    <option value="only_me">Only me</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label htmlFor="p-vis" className="text-xs font-semibold text-secondary">
                    Profile visibility
                  </label>
                  <select
                    id="p-vis"
                    value={privacy.profileVisibility}
                    onChange={(e) => setPrivacy({ ...privacy, profileVisibility: e.target.value })}
                    className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink"
                  >
                    <option value="public">Public</option>
                    <option value="friends">Friends only</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label htmlFor="p-req" className="text-xs font-semibold text-secondary">
                    Who can send friend requests
                  </label>
                  <select
                    id="p-req"
                    value={privacy.whoCanSendRequests}
                    onChange={(e) => setPrivacy({ ...privacy, whoCanSendRequests: e.target.value })}
                    className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink"
                  >
                    <option value="everyone">Everyone</option>
                    <option value="friends_of_friends">Friends of friends</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label htmlFor="p-msg" className="text-xs font-semibold text-secondary">
                    Who can message you
                  </label>
                  <select
                    id="p-msg"
                    value={privacy.whoCanMessageMe}
                    onChange={(e) => setPrivacy({ ...privacy, whoCanMessageMe: e.target.value })}
                    className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink"
                  >
                    <option value="everyone">Everyone</option>
                    <option value="friends">Friends only</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                <ToggleRow
                  label="Show active online status"
                  description="Let friends see a green dot when you are active on Alap"
                  checked={privacy.showOnlineStatus}
                  onChange={(v) => setPrivacy({ ...privacy, showOnlineStatus: v })}
                />
                <ToggleRow
                  label="Show message read receipts"
                  description="Display checkmarks when you have read incoming messages"
                  checked={privacy.showReadReceipts}
                  onChange={(v) => setPrivacy({ ...privacy, showReadReceipts: v })}
                />
                <ToggleRow
                  label="Allow @mentions and tagging"
                  description="Allow others to mention your @username in posts and comments"
                  checked={privacy.allowTagging}
                  onChange={(v) => setPrivacy({ ...privacy, allowTagging: v })}
                />
                <ToggleRow
                  label="Discoverable by email address"
                  description="Allow people who know your email to find your profile"
                  checked={privacy.searchableByEmail}
                  onChange={(v) => setPrivacy({ ...privacy, searchableByEmail: v })}
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingPrivacy}
                  className="rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-card disabled:opacity-50"
                >
                  {savingPrivacy ? 'Saving…' : 'Save privacy'}
                </button>
              </div>
            </form>
          )}

          {section === 'notifications' && (
            <form
              onSubmit={handleSaveNotifications}
              className="space-y-4 rounded-3xl border border-line bg-card p-6"
            >
              <div>
                <h2 className="font-display text-base font-bold text-ink">
                  Notification preferences
                </h2>
                <p className="text-xs text-muted">
                  Choose which real-time alerts and email updates you want to receive.
                </p>
              </div>

              <div className="space-y-2.5">
                <ToggleRow
                  label="Post & story reactions"
                  description="When someone reacts to your posts or stories"
                  checked={notifPrefs.reactions}
                  onChange={(v) => setNotifPrefs({ ...notifPrefs, reactions: v })}
                />
                <ToggleRow
                  label="Comments & replies"
                  description="When someone comments on your post or replies to you"
                  checked={notifPrefs.comments}
                  onChange={(v) => setNotifPrefs({ ...notifPrefs, comments: v })}
                />
                <ToggleRow
                  label="Friend requests"
                  description="Incoming requests and accepted friendships"
                  checked={notifPrefs.friendRequests}
                  onChange={(v) => setNotifPrefs({ ...notifPrefs, friendRequests: v })}
                />
                <ToggleRow
                  label="New followers"
                  description="When someone starts following your profile"
                  checked={notifPrefs.followers}
                  onChange={(v) => setNotifPrefs({ ...notifPrefs, followers: v })}
                />
                <ToggleRow
                  label="@mentions"
                  description="When someone mentions your @username in a post"
                  checked={notifPrefs.mentions}
                  onChange={(v) => setNotifPrefs({ ...notifPrefs, mentions: v })}
                />
                <ToggleRow
                  label="Event RSVPs"
                  description="When people RSVP to events you host"
                  checked={notifPrefs.events}
                  onChange={(v) => setNotifPrefs({ ...notifPrefs, events: v })}
                />
                <ToggleRow
                  label="Weekly email digest"
                  description="Receive a calm weekly summary via Nodemailer"
                  checked={notifPrefs.emailDigest}
                  onChange={(v) => setNotifPrefs({ ...notifPrefs, emailDigest: v })}
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingNotifs}
                  className="rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-card disabled:opacity-50"
                >
                  {savingNotifs ? 'Saving…' : 'Save notifications'}
                </button>
              </div>
            </form>
          )}

          {section === 'blocking' && (
            <section className="space-y-4 rounded-3xl border border-line bg-card p-6">
              <div>
                <h2 className="font-display text-base font-bold text-ink">Blocked users</h2>
                <p className="text-xs text-muted">
                  Blocked accounts cannot send you friend requests, follow you, or trigger notifications.
                </p>
              </div>

              <div className="space-y-2">
                <input
                  type="search"
                  value={blockSearch}
                  onChange={(e) => setBlockSearch(e.target.value)}
                  placeholder="Search a user to block…"
                  className="w-full rounded-xl border border-line bg-canvas px-3.5 py-2 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none"
                />
                {blockCandidates.length > 0 && (
                  <ul className="divide-y divide-line rounded-2xl border border-line bg-canvas">
                    {blockCandidates.map((u) => (
                      <li key={u._id} className="flex items-center justify-between px-3.5 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <Avatar user={u} size="xs" />
                          <div>
                            <p className="text-xs font-semibold text-ink">{u.name}</p>
                            <p className="text-[11px] text-muted">@{u.username}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleBlock(u)}
                          className="rounded-xl bg-danger-soft px-3 py-1 text-xs font-semibold text-danger hover:bg-danger hover:text-white"
                        >
                          Block
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {blockedUsers.length === 0 ? (
                <p className="rounded-2xl border border-line bg-canvas p-6 text-center text-xs text-muted">
                  You haven&apos;t blocked anyone.
                </p>
              ) : (
                <ul className="divide-y divide-line rounded-2xl border border-line bg-canvas">
                  {blockedUsers.map((u) => (
                    <li key={u._id} className="flex items-center justify-between px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar user={u} size="sm" />
                        <div>
                          <p className="text-sm font-semibold text-ink">{u.name}</p>
                          <p className="text-xs text-muted">@{u.username}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleUnblock(u)}
                        className="rounded-xl border border-line bg-card px-3.5 py-1.5 text-xs font-semibold text-ink hover:bg-subtle"
                      >
                        Unblock
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {section === 'security' && (
            <>
              <form
                onSubmit={handleChangePassword}
                className="space-y-4 rounded-3xl border border-line bg-card p-6"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-display text-base font-bold text-ink">Change password</h2>
                    <p className="text-xs text-muted">
                      Sign-in method:{' '}
                      <strong className="text-ink">
                        {user?.authProvider === 'google' ? 'Google OAuth 2.0' : 'Email & password'}
                      </strong>
                    </p>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label htmlFor="cur-pw" className="text-xs font-semibold text-secondary">
                      Current password
                    </label>
                    <input
                      id="cur-pw"
                      type={showPw ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Current password"
                      className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="new-pw" className="text-xs font-semibold text-secondary">
                      New password
                    </label>
                    <div className="relative">
                      <input
                        id="new-pw"
                        type={showPw ? 'text' : 'password'}
                        autoComplete="new-password"
                        minLength={6}
                        required
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="At least 6 characters"
                        className="w-full rounded-xl border border-line bg-canvas py-2 pr-10 pl-3 text-sm text-ink focus:border-accent focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPw((v) => !v)}
                        aria-label={showPw ? 'Hide passwords' : 'Show passwords'}
                        className="absolute top-1/2 right-2 -translate-y-1/2 p-1 text-muted hover:text-ink"
                      >
                        {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingPw}
                    className="rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-card disabled:opacity-50"
                  >
                    {savingPw ? 'Updating…' : 'Update password'}
                  </button>
                </div>
              </form>

              <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-danger/30 bg-danger-soft/60 p-6">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-danger">
                    <AlertTriangle className="h-4 w-4" />
                    <h2 className="font-display text-base font-bold">Delete account</h2>
                  </div>
                  <p className="text-xs text-secondary">
                    Permanently remove your profile, posts, and connections. This cannot be undone.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteOpen(true)}
                  className="rounded-xl bg-danger px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90"
                >
                  Delete account
                </button>
              </section>
            </>
          )}
        </div>
      </div>

      <ModalDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete your Alap account?"
      >
        <form onSubmit={handleDeleteAccount} className="space-y-4 p-5">
          <p className="text-sm text-secondary">
            This permanently deletes your profile, posts, and connections. Enter your password to
            confirm.
          </p>
          {user?.authProvider !== 'google' && (
            <div className="space-y-1">
              <label htmlFor="del-pw" className="text-xs font-semibold text-secondary">
                Confirm password
              </label>
              <input
                id="del-pw"
                type="password"
                required
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-line bg-canvas px-3.5 py-2 text-sm text-ink focus:border-danger focus:outline-none"
              />
            </div>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              autoFocus
              onClick={() => setDeleteOpen(false)}
              className="rounded-xl border border-line px-4 py-2 text-xs font-semibold text-secondary hover:bg-subtle"
            >
              Keep account
            </button>
            <button
              type="submit"
              disabled={deleting}
              className="rounded-xl bg-danger px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
            >
              {deleting ? 'Deleting…' : 'Permanently delete'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
