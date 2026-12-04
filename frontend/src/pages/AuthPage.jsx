import { Check, Eye, EyeOff, Sparkles, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AlapLogo from '../components/common/AlapLogo';
import GoogleAuthButton from '../components/common/GoogleAuthButton';
import ModalDialog from '../components/common/ModalDialog';
import api from '../services/api';
import {
  clearAuthError,
  demoLoginUser,
  loginUser,
  registerUser,
} from '../store/slices/authSlice';
import { addToast } from '../store/slices/uiSlice';

function getPasswordStrength(pw = '') {
  if (!pw) return { score: 0, label: '', color: '' };
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;

  const levels = [
    { label: 'Too short', color: 'bg-danger' },
    { label: 'Weak', color: 'bg-danger' },
    { label: 'Fair', color: 'bg-warning' },
    { label: 'Good', color: 'bg-accent' },
    { label: 'Strong', color: 'bg-success' },
  ];
  return { score, ...levels[score] };
}

function getMaxBirthdayIso() {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 13);
  return d.toISOString().slice(0, 10);
}

export default function AuthPage({ defaultMode = 'login' }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { loading, error, user } = useSelector((state) => state.auth);

  const [mode, setMode] = useState(defaultMode);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [usernameStatus, setUsernameStatus] = useState(null); // null | 'checking' | 'available' | 'taken'
  const [email, setEmail] = useState('');
  const [birthday, setBirthday] = useState('');
  const [gender, setGender] = useState('');
  const [password, setPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api
      .get('/stats')
      .then((res) => setStats(res.data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setMode(defaultMode);
    dispatch(clearAuthError());
  }, [defaultMode, dispatch]);

  useEffect(() => {
    if (user) navigate('/', { replace: true });
  }, [user, navigate]);

  useEffect(() => {
    const oauthErr = searchParams.get('oauthError');
    if (oauthErr) {
      dispatch(addToast(`Google sign-in could not complete (${oauthErr})`, 'error'));
    }
  }, [searchParams, dispatch]);

  // Debounced live username availability check
  useEffect(() => {
    if (mode !== 'register') return undefined;
    const clean = username.trim().toLowerCase().replace(/[^a-z0-9._-]/g, '');
    if (clean.length < 3) {
      setUsernameStatus(null);
      return undefined;
    }
    setUsernameStatus('checking');
    const timer = setTimeout(() => {
      api
        .get('/auth/check-username', { params: { username: clean } })
        .then((res) => setUsernameStatus(res.data.available ? 'available' : 'taken'))
        .catch(() => setUsernameStatus(null));
    }, 300);
    return () => clearTimeout(timer);
  }, [mode, username]);

  const strength = getPasswordStrength(password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (mode === 'register') {
      if (!acceptedTerms) {
        dispatch(addToast('Please accept the Terms and Privacy Policy to continue', 'error'));
        return;
      }
      const res = await dispatch(
        registerUser({
          name,
          email,
          password,
          ...(username.trim() ? { username: username.trim() } : {}),
          ...(birthday ? { birthday } : {}),
          ...(gender ? { gender } : {}),
        })
      );
      if (registerUser.fulfilled.match(res)) {
        dispatch(addToast('Welcome to Alap! Verification code sent via email.', 'success'));
        navigate('/verify-email');
      }
    } else {
      const res = await dispatch(loginUser({ identifier: email, password }));
      if (loginUser.fulfilled.match(res)) {
        dispatch(addToast('Welcome back to Alap', 'success'));
        navigate('/');
      }
    }
  };

  const handleDemoLogin = async () => {
    const res = await dispatch(demoLoginUser('anika@alap.social'));
    if (demoLoginUser.fulfilled.match(res)) {
      dispatch(addToast('Signed in as demo member Anika Rahman', 'success'));
      navigate('/');
    }
  };

  const switchMode = (next) => {
    dispatch(clearAuthError());
    navigate(next === 'register' ? '/register' : '/login', { replace: true });
  };

  return (
    <div className="flex min-h-dvh flex-col bg-canvas lg:flex-row">
      {/* Left Minimalist Brand Editorial Showcase */}
      <section className="flex flex-1 flex-col justify-between border-b border-line bg-card p-8 lg:border-r lg:border-b-0 lg:p-14">
        <AlapLogo size="lg" />

        <div className="my-10 max-w-md space-y-5">
          <p className="inline-flex items-center gap-1.5 rounded-full border border-line bg-subtle px-3 py-1 text-xs font-medium text-secondary">
            <Sparkles className="h-3.5 w-3.5 text-accent" />
            Minimal social architecture
          </p>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            Everything social, distilled to what matters.
          </h1>
          <p className="text-sm leading-relaxed text-secondary sm:text-base">
            Share stories, react, vote on polls, build circles, host events, browse marketplace
            listings, and message friends in real time — without the visual clutter.
          </p>

          <dl className="grid grid-cols-2 gap-3 pt-2 text-xs">
            {[
              ['Live Messenger', 'Instant Socket.IO chat & typing status'],
              ['Rich Posts & Stories', '6 reactions, nested replies, polls & 24h stories'],
              ['Circles & Events', 'Topic communities, RSVPs & local listings'],
              ['Secured by Design', 'JWT rotation, Helmet, Nodemailer & Google OAuth'],
            ].map(([title, desc]) => (
              <div key={title} className="rounded-2xl border border-line bg-canvas p-3.5">
                <dt className="font-semibold text-ink">{title}</dt>
                <dd className="mt-1 text-muted">{desc}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="space-y-2 text-xs text-muted">
          {stats && (
            <div className="flex flex-wrap gap-4 text-secondary">
              <span>
                <strong className="text-ink">{stats.members}</strong> members
              </span>
              <span>
                <strong className="text-ink">{stats.posts}</strong> posts
              </span>
              <span>
                <strong className="text-ink">{stats.circles}</strong> circles
              </span>
              <span>
                <strong className="text-ink">{stats.upcomingEvents}</strong> upcoming events
              </span>
            </div>
          )}
          <p>Built with MongoDB · Express · React · Node.js · Redux Toolkit · Tailwind CSS v4</p>
        </div>
      </section>

      {/* Right Auth Form */}
      <main className="flex flex-1 items-center justify-center p-5 sm:p-10">
        <div className="w-full max-w-[440px] space-y-5 rounded-3xl border border-line bg-card p-6 shadow-sm sm:p-8">
          {/* Segmented Mode Switcher */}
          <div className="grid grid-cols-2 rounded-2xl bg-subtle p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`rounded-xl py-2 transition ${
                mode === 'login' ? 'bg-card text-ink shadow-xs' : 'text-muted hover:text-ink'
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`rounded-xl py-2 transition ${
                mode === 'register' ? 'bg-card text-ink shadow-xs' : 'text-muted hover:text-ink'
              }`}
            >
              Create account
            </button>
          </div>

          <div className="space-y-1">
            <h2 className="font-display text-2xl font-bold tracking-tight text-ink">
              {mode === 'register' ? 'Create your Alap account' : 'Welcome back'}
            </h2>
            <p className="text-xs text-muted">
              {mode === 'register'
                ? 'Set up your profile in under a minute.'
                : 'Sign in with your email, username, or Google.'}
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs font-medium text-danger"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <>
                <div className="space-y-1.5">
                  <label htmlFor="full-name" className="block text-xs font-semibold text-secondary">
                    Full name
                  </label>
                  <input
                    id="full-name"
                    name="full-name"
                    type="text"
                    autoComplete="name"
                    enterKeyHint="next"
                    minLength={2}
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Anika Rahman"
                    className="w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-muted focus:border-accent focus:bg-card focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="reg-username" className="block text-xs font-semibold text-secondary">
                      Username <span className="font-normal text-muted">(optional)</span>
                    </label>
                    {usernameStatus === 'available' && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-success">
                        <Check className="h-3 w-3" /> Available
                      </span>
                    )}
                    {usernameStatus === 'taken' && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-danger">
                        <X className="h-3 w-3" /> Taken
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm text-muted">
                      @
                    </span>
                    <input
                      id="reg-username"
                      name="handle"
                      type="text"
                      spellCheck={false}
                      autoCapitalize="none"
                      enterKeyHint="next"
                      value={username}
                      onChange={(e) =>
                        setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, ''))
                      }
                      placeholder="auto-generated if blank"
                      className="w-full rounded-xl border border-line bg-canvas py-2.5 pr-3.5 pl-8 text-sm text-ink placeholder:text-muted focus:border-accent focus:bg-card focus:outline-none"
                    />
                  </div>
                </div>
              </>
            )}

            <div className="space-y-1.5">
              <label htmlFor="email" className="block text-xs font-semibold text-secondary">
                {mode === 'register' ? 'Email address' : 'Email or username'}
              </label>
              <input
                id="email"
                name="email"
                type={mode === 'register' ? 'email' : 'text'}
                autoComplete="username"
                spellCheck={false}
                autoCapitalize="none"
                enterKeyHint="next"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-muted focus:border-accent focus:bg-card focus:outline-none"
              />
            </div>

            {mode === 'register' && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="reg-bday" className="block text-xs font-semibold text-secondary">
                    Date of birth
                  </label>
                  <input
                    id="reg-bday"
                    name="bday"
                    type="date"
                    autoComplete="bday"
                    max={getMaxBirthdayIso()}
                    required
                    value={birthday}
                    onChange={(e) => setBirthday(e.target.value)}
                    className="w-full rounded-xl border border-line bg-canvas px-3 py-2.5 text-sm text-ink focus:border-accent focus:bg-card focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="reg-gender" className="block text-xs font-semibold text-secondary">
                    Gender <span className="font-normal text-muted">(optional)</span>
                  </label>
                  <select
                    id="reg-gender"
                    name="sex"
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full rounded-xl border border-line bg-canvas px-3 py-2.5 text-sm text-ink focus:border-accent focus:bg-card focus:outline-none"
                  >
                    <option value="">Select…</option>
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Non-binary">Non-binary</option>
                    <option value="Prefer not to say">Prefer not to say</option>
                  </select>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="block text-xs font-semibold text-secondary">
                  Password
                </label>
                {mode === 'login' && (
                  <Link
                    to="/forgot-password"
                    className="text-xs font-medium text-accent hover:underline"
                  >
                    Forgot password?
                  </Link>
                )}
              </div>
              <div className="relative">
                <input
                  id="password"
                  name={mode === 'register' ? 'new-password' : 'current-password'}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  enterKeyHint="done"
                  minLength={mode === 'register' ? 8 : 6}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'register' ? 'At least 8 characters' : 'Enter your password'}
                  className="w-full rounded-xl border border-line bg-canvas py-2.5 pr-11 pl-3.5 text-sm text-ink placeholder:text-muted focus:border-accent focus:bg-card focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1.5 text-muted transition hover:bg-subtle hover:text-ink"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              {mode === 'register' && password.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4].map((step) => (
                      <span
                        key={step}
                        className={`h-1 flex-1 rounded-full transition ${
                          strength.score >= step ? strength.color : 'bg-line'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-muted">
                    <span>Strength: {strength.label}</span>
                    <span>8+ chars, upper/lower, number</span>
                  </div>
                </div>
              )}
            </div>

            {mode === 'register' && (
              <label className="flex cursor-pointer items-start gap-2.5 pt-0.5 text-xs text-secondary">
                <input
                  type="checkbox"
                  required
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-accent"
                />
                <span>
                  I agree to the{' '}
                  <button
                    type="button"
                    onClick={() => setTermsOpen(true)}
                    className="font-semibold text-accent hover:underline"
                  >
                    Terms of Service & Privacy Policy
                  </button>
                  .
                </span>
              </label>
            )}

            <button
              type="submit"
              disabled={loading || (mode === 'register' && usernameStatus === 'taken')}
              className="w-full rounded-xl bg-ink py-2.5 text-sm font-semibold text-card transition hover:opacity-90 disabled:opacity-50"
            >
              {loading
                ? 'Please wait…'
                : mode === 'register'
                ? 'Create account'
                : 'Sign in'}
            </button>
          </form>

          <div className="relative flex items-center py-0.5">
            <div className="flex-1 border-t border-line" />
            <span className="px-3 text-[11px] font-medium tracking-wider text-muted uppercase">
              or
            </span>
            <div className="flex-1 border-t border-line" />
          </div>

          <div className="space-y-2.5">
            <GoogleAuthButton />
            <button
              type="button"
              disabled={loading}
              onClick={handleDemoLogin}
              className="w-full rounded-xl border border-accent/25 bg-accent-soft px-4 py-2.5 text-xs font-semibold text-accent transition hover:bg-accent/15 disabled:opacity-50"
            >
              Instant Demo Access — Explore as Anika Rahman
            </button>
          </div>
        </div>
      </main>

      <ModalDialog
        open={termsOpen}
        onClose={() => setTermsOpen(false)}
        title="Terms of Service & Privacy Policy"
      >
        <div className="space-y-3 p-5 text-sm leading-relaxed text-secondary">
          <p>
            Welcome to <strong className="text-ink">Alap</strong>. By creating an account, you agree
            to treat community members respectfully, share only content you have rights to post, and
            keep your credentials secure.
          </p>
          <p>
            We store only the profile details, posts, and messages you explicitly share. You can
            export a copy of your data or permanently delete your account anytime from{' '}
            <strong className="text-ink">Settings</strong>.
          </p>
        </div>
      </ModalDialog>
    </div>
  );
}
