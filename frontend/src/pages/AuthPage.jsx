import { Eye, EyeOff, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AlapLogo from '../components/common/AlapLogo';
import GoogleAuthButton from '../components/common/GoogleAuthButton';
import api from '../services/api';
import {
  clearAuthError,
  demoLoginUser,
  loginUser,
  registerUser,
} from '../store/slices/authSlice';
import { addToast } from '../store/slices/uiSlice';

export default function AuthPage({ defaultMode = 'login' }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { loading, error, user } = useSelector((state) => state.auth);

  const [mode, setMode] = useState(defaultMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (mode === 'register') {
      const res = await dispatch(registerUser({ name, email, password }));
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
            Share stories, react, vote on polls, build circles, browse local marketplace listings,
            and message friends in real time — without the visual clutter.
          </p>

          <dl className="grid grid-cols-2 gap-3 pt-2 text-xs">
            {[
              ['Live Messenger', 'Instant Socket.IO chat & typing status'],
              ['Rich Posts & Stories', '6 reactions, nested replies, polls & 24h stories'],
              ['Circles & Market', 'Topic communities and local listings'],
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
      <main className="flex flex-1 items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-[410px] space-y-6 rounded-3xl border border-line bg-card p-7 shadow-sm sm:p-8">
          <div className="space-y-1.5">
            <h2 className="font-display text-2xl font-bold tracking-tight text-ink">
              {mode === 'register' ? 'Create your Alap account' : 'Sign in to Alap'}
            </h2>
            <p className="text-sm text-muted">
              {mode === 'register'
                ? 'Join with your email or Google in seconds.'
                : 'Welcome back. Enter your details below.'}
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

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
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
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Anika Rahman"
                  className="w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-muted focus:border-accent focus:bg-card focus:outline-none"
                />
              </div>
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
                  minLength={6}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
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
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-ink py-2.5 text-sm font-semibold text-card transition hover:opacity-90 disabled:opacity-50"
            >
              {loading
                ? 'Please wait...'
                : mode === 'register'
                ? 'Create account'
                : 'Sign in'}
            </button>
          </form>

          <div className="relative flex items-center py-1">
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

          <p className="text-center text-xs text-muted">
            {mode === 'register' ? (
              <>
                Already have an account?{' '}
                <Link to="/login" className="font-semibold text-ink hover:underline">
                  Sign in
                </Link>
              </>
            ) : (
              <>
                New to Alap?{' '}
                <Link to="/register" className="font-semibold text-ink hover:underline">
                  Create an account
                </Link>
              </>
            )}
          </p>
        </div>
      </main>
    </div>
  );
}
