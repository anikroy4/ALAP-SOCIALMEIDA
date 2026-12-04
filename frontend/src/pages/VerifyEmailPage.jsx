import { CheckCircle2, ExternalLink, Mail, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AlapLogo from '../components/common/AlapLogo';
import { resendVerificationMail, verifyEmailAccount } from '../store/slices/authSlice';
import { addToast } from '../store/slices/uiSlice';

export default function VerifyEmailPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, verificationMeta } = useSelector((state) => state.auth);

  const [otp, setOtp] = useState('');
  const [email, setEmail] = useState(user?.email || '');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [verified, setVerified] = useState(Boolean(user?.isVerified));

  // Auto-verify if opened via email link token
  useEffect(() => {
    const token = searchParams.get('token');
    if (!token) return;
    setSubmitting(true);
    dispatch(verifyEmailAccount({ token })).then((res) => {
      setSubmitting(false);
      if (verifyEmailAccount.fulfilled.match(res)) {
        setVerified(true);
        dispatch(addToast('Email verified! Welcome to Alap.', 'success'));
      } else {
        setError(res.payload || 'Verification link is invalid or expired');
      }
    });
  }, [searchParams, dispatch]);

  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const res = await dispatch(verifyEmailAccount({ otp, email: user?.email || email }));
    setSubmitting(false);
    if (verifyEmailAccount.fulfilled.match(res)) {
      setVerified(true);
      dispatch(addToast('Email verified successfully!', 'success'));
    } else {
      setError(res.payload || 'Invalid verification code');
    }
  };

  const handleResend = async () => {
    setResending(true);
    const res = await dispatch(resendVerificationMail());
    setResending(false);
    if (resendVerificationMail.fulfilled.match(res)) {
      dispatch(addToast('Fresh verification email sent via Nodemailer', 'success'));
    } else {
      dispatch(addToast(res.payload || 'Could not resend email', 'error'));
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-canvas p-6">
      <div className="w-full max-w-md space-y-5 rounded-3xl border border-line bg-card p-8 shadow-sm">
        <div className="flex items-center justify-between">
          <Link to="/" aria-label="Alap home">
            <AlapLogo size="sm" />
          </Link>
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-accent-soft text-accent">
            {verified ? <CheckCircle2 className="h-5 w-5" /> : <Mail className="h-5 w-5" />}
          </div>
        </div>

        {verified ? (
          <div className="space-y-4">
            <h1 className="font-display text-2xl font-bold text-ink">Email verified</h1>
            <p className="text-sm text-secondary">
              Your Alap account is verified and ready to use.
            </p>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="w-full rounded-xl bg-ink py-2.5 text-sm font-semibold text-card transition hover:opacity-90"
            >
              Continue to feed
            </button>
          </div>
        ) : (
          <>
            <div className="space-y-1.5">
              <h1 className="font-display text-2xl font-bold text-ink">Verify your email</h1>
              <p className="text-sm text-secondary">
                Enter the 6-digit code sent via Nodemailer to{' '}
                <span className="font-medium text-ink">{user?.email || 'your inbox'}</span>.
              </p>
            </div>

            {verificationMeta?.devOtp && (
              <div className="space-y-1.5 rounded-2xl border border-accent/25 bg-accent-soft p-3.5 text-xs text-ink">
                <p className="font-semibold text-accent">Development Mail Preview</p>
                <p>
                  6-digit code:{' '}
                  <strong className="font-mono text-sm tracking-widest">
                    {verificationMeta.devOtp}
                  </strong>
                </p>
                {verificationMeta.mailPreviewUrl && (
                  <a
                    href={verificationMeta.mailPreviewUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-accent hover:underline"
                  >
                    Open Ethereal email preview <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs font-medium text-danger"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleOtpSubmit} className="space-y-4">
              {!user && (
                <div className="space-y-1.5">
                  <label htmlFor="verify-email" className="block text-xs font-semibold text-secondary">
                    Email address
                  </label>
                  <input
                    id="verify-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="verify-otp" className="block text-xs font-semibold text-secondary">
                  6-digit verification code
                </label>
                <input
                  id="verify-otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                  className="w-full rounded-xl border border-line bg-canvas px-4 py-3 text-center font-mono text-xl font-bold tracking-[0.35em] text-ink focus:border-accent focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || otp.length < 6}
                className="w-full rounded-xl bg-ink py-2.5 text-sm font-semibold text-card transition hover:opacity-90 disabled:opacity-50"
              >
                {submitting ? 'Verifying...' : 'Verify email'}
              </button>
            </form>

            <div className="flex items-center justify-between pt-1 text-xs">
              {user ? (
                <button
                  type="button"
                  disabled={resending}
                  onClick={handleResend}
                  className="inline-flex items-center gap-1.5 font-medium text-accent hover:underline disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${resending ? 'animate-spin' : ''}`} />
                  Resend code
                </button>
              ) : (
                <Link to="/login" className="font-medium text-accent hover:underline">
                  Back to sign in
                </Link>
              )}
              {user && (
                <Link to="/" className="font-medium text-muted hover:text-ink">
                  Skip for now →
                </Link>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
