import { CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import AlapLogo from '../components/common/AlapLogo';
import api from '../services/api';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await api.post('/auth/reset-password', { token, password });
      setDone(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Reset link is invalid or expired');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-canvas p-6">
      <div className="w-full max-w-md space-y-5 rounded-3xl border border-line bg-card p-8 shadow-sm">
        <Link to="/login" aria-label="Alap sign in" className="inline-block">
          <AlapLogo size="sm" />
        </Link>
        {done ? (
          <div className="space-y-4">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-success-soft text-success">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h1 className="font-display text-2xl font-bold text-ink">Password updated</h1>
            <p className="text-sm text-secondary">
              Your new password has been saved. Sign in to continue.
            </p>
            <Link
              to="/login"
              className="block w-full rounded-xl bg-ink py-2.5 text-center text-sm font-semibold text-card transition hover:opacity-90"
            >
              Go to sign in
            </Link>
          </div>
        ) : (
          <>
            <div className="space-y-1">
              <h1 className="font-display text-2xl font-bold text-ink">Choose a new password</h1>
              <p className="text-sm text-secondary">
                Create a strong new password for your Alap account.
              </p>
            </div>

            {error && (
              <div className="rounded-xl border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs font-medium text-danger">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="new-reset-password"
                  className="block text-xs font-semibold text-secondary"
                >
                  New password
                </label>
                <div className="relative">
                  <input
                    id="new-reset-password"
                    name="new-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    minLength={6}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full rounded-xl border border-line bg-canvas py-2.5 pr-11 pl-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1.5 text-muted hover:bg-subtle hover:text-ink"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !token}
                className="w-full rounded-xl bg-ink py-2.5 text-sm font-semibold text-card transition hover:opacity-90 disabled:opacity-50"
              >
                {loading ? 'Updating...' : 'Save new password'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
