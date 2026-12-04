import { ArrowLeft, ExternalLink, KeyRound } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import AlapLogo from '../components/common/AlapLogo';
import api from '../services/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to process reset request');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-canvas p-6">
      <div className="w-full max-w-md space-y-5 rounded-3xl border border-line bg-card p-8 shadow-sm">
        <div className="flex items-center justify-between">
          <Link to="/login" aria-label="Alap sign in">
            <AlapLogo size="sm" />
          </Link>
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-subtle text-ink">
            <KeyRound className="h-5 w-5" />
          </div>
        </div>

        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold text-ink">Reset your password</h1>
          <p className="text-sm text-secondary">
            Enter your account email and we will send a secure reset link via Nodemailer.
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs font-medium text-danger">
            {error}
          </div>
        )}

        {result ? (
          <div className="space-y-3 rounded-2xl border border-line bg-subtle p-4 text-sm text-secondary">
            <p className="font-medium text-ink">{result.message}</p>
            {result.mailPreviewUrl && (
              <a
                href={result.mailPreviewUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
              >
                Open Ethereal email preview <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            {result.devResetToken && (
              <div className="pt-1">
                <Link
                  to={`/reset-password?token=${result.devResetToken}`}
                  className="inline-flex text-xs font-semibold text-accent hover:underline"
                >
                  Open dev reset link directly →
                </Link>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="reset-email" className="block text-xs font-semibold text-secondary">
                Email address
              </label>
              <input
                id="reset-email"
                type="email"
                autoComplete="username"
                spellCheck={false}
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-ink py-2.5 text-sm font-semibold text-card transition hover:opacity-90 disabled:opacity-50"
            >
              {loading ? 'Sending link...' : 'Send reset link'}
            </button>
          </form>
        )}

        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to sign in
        </Link>
      </div>
    </div>
  );
}
