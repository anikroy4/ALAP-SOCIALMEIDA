import {
  BadgeCheck,
  Eye,
  EyeOff,
  Lock,
  Monitor,
  Moon,
  Shield,
  Sun,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { updateUserSettings } from '../store/slices/authSlice';
import { addToast } from '../store/slices/uiSlice';
import { applyColorScheme, getStoredScheme, getSystemScheme } from '../utils/theme';

export default function SettingsPage() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);

  const [scheme, setScheme] = useState(getStoredScheme);
  const [systemScheme, setSystemScheme] = useState(getSystemScheme);

  const [defaultPostAudience, setDefaultPostAudience] = useState(
    user?.privacy?.defaultPostAudience || 'public'
  );
  const [whoCanSendRequests, setWhoCanSendRequests] = useState(
    user?.privacy?.whoCanSendRequests || 'everyone'
  );
  const [showOnlineStatus, setShowOnlineStatus] = useState(
    user?.privacy?.showOnlineStatus !== false
  );

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [savingPrivacy, setSavingPrivacy] = useState(false);
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return;
    const onChange = () => setSystemScheme(mq.matches ? 'dark' : 'light');
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const handleSchemeChange = (next) => {
    const applied = applyColorScheme(next);
    setScheme(applied);
    dispatch(addToast(`Appearance set to ${applied}`, 'neutral'));
  };

  const handleSavePrivacy = async (e) => {
    e.preventDefault();
    setSavingPrivacy(true);
    const res = await dispatch(
      updateUserSettings({ defaultPostAudience, whoCanSendRequests, showOnlineStatus })
    );
    setSavingPrivacy(false);
    if (updateUserSettings.fulfilled.match(res)) {
      dispatch(addToast('Privacy preferences updated', 'success'));
    } else {
      dispatch(addToast(res.payload || 'Update failed', 'error'));
    }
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

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">Settings</h1>
        <p className="text-xs text-muted">
          Personalize your appearance, privacy controls, and account security.
        </p>
      </div>

      {/* Appearance (3-State System / Light / Dark Color Scheme) */}
      <section className="space-y-3 rounded-2xl border border-line bg-card p-5">
        <div>
          <h2 className="font-display text-base font-bold text-ink">Appearance</h2>
          <p className="text-xs text-muted">
            Follow your device theme or pin an explicit color scheme.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5" role="radiogroup" aria-label="Color scheme">
          {[
            {
              id: 'system',
              label: `System`,
              sub: `Currently ${systemScheme}`,
              icon: Monitor,
            },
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

      {/* Account & Email Verification */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-card p-5">
        <div className="space-y-0.5">
          <div className="flex items-center gap-1.5">
            <h2 className="font-display text-base font-bold text-ink">Account verification</h2>
            {user?.isVerified && <BadgeCheck className="h-4 w-4 text-accent" />}
          </div>
          <p className="text-xs text-secondary">{user?.email}</p>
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
            Verify via email
          </Link>
        )}
      </section>

      {/* Privacy Controls */}
      <form
        onSubmit={handleSavePrivacy}
        className="space-y-4 rounded-2xl border border-line bg-card p-5"
      >
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-accent" />
          <h2 className="font-display text-base font-bold text-ink">Privacy</h2>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <label htmlFor="set-aud" className="text-xs font-semibold text-secondary">
              Default post audience
            </label>
            <select
              id="set-aud"
              value={defaultPostAudience}
              onChange={(e) => setDefaultPostAudience(e.target.value)}
              className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink"
            >
              <option value="public">Public</option>
              <option value="friends">Friends only</option>
              <option value="only_me">Only me</option>
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="set-req" className="text-xs font-semibold text-secondary">
              Who can send friend requests
            </label>
            <select
              id="set-req"
              value={whoCanSendRequests}
              onChange={(e) => setWhoCanSendRequests(e.target.value)}
              className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink"
            >
              <option value="everyone">Everyone</option>
              <option value="friends_of_friends">Friends of friends</option>
            </select>
          </div>
        </div>

        <label className="flex items-center justify-between rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink">
          <span>Show active online status in Messenger</span>
          <input
            type="checkbox"
            checked={showOnlineStatus}
            onChange={(e) => setShowOnlineStatus(e.target.checked)}
            className="h-4 w-4 accent-accent"
          />
        </label>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingPrivacy}
            className="rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-card disabled:opacity-50"
          >
            {savingPrivacy ? 'Saving...' : 'Save privacy'}
          </button>
        </div>
      </form>

      {/* Security / Password */}
      <form
        onSubmit={handleChangePassword}
        className="space-y-4 rounded-2xl border border-line bg-card p-5"
      >
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-accent" />
          <h2 className="font-display text-base font-bold text-ink">Security & password</h2>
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
            {savingPw ? 'Updating...' : 'Update password'}
          </button>
        </div>
      </form>
    </div>
  );
}
