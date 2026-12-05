import { GoogleLogin } from '@react-oauth/google';
import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { googleLoginUser } from '../../store/slices/authSlice';
import { addToast } from '../../store/slices/uiSlice';
import ModalDialog from './ModalDialog';

const ENV_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
const API_BASE =
  import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '/api' : 'http://localhost:5000/api');

export default function GoogleAuthButton() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [serverConfig, setServerConfig] = useState({
    enabled: Boolean(ENV_CLIENT_ID),
    oauthRedirectEnabled: false,
  });
  const [setupOpen, setSetupOpen] = useState(false);

  useEffect(() => {
    api
      .get('/auth/google/config')
      .then((res) => setServerConfig(res.data))
      .catch(() => {});
  }, []);

  if (ENV_CLIENT_ID) {
    return (
      <div className="flex w-full justify-center">
        <GoogleLogin
          onSuccess={async (credentialResponse) => {
            if (!credentialResponse.credential) return;
            const result = await dispatch(googleLoginUser(credentialResponse.credential));
            if (googleLoginUser.fulfilled.match(result)) {
              dispatch(addToast('Signed in with Google', 'success'));
              navigate('/');
            } else {
              dispatch(addToast(result.payload || 'Google sign-in failed', 'error'));
            }
          }}
          onError={() => dispatch(addToast('Google sign-in was cancelled or failed', 'error'))}
          shape="pill"
          size="large"
          width="360"
          text="continue_with"
        />
      </div>
    );
  }

  const handleFallbackClick = () => {
    if (serverConfig.oauthRedirectEnabled) {
      window.location.href = `${API_BASE}/auth/google/start`;
      return;
    }
    setSetupOpen(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleFallbackClick}
        className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-line bg-card px-4 py-2.5 text-sm font-medium text-ink transition hover:bg-subtle"
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.29v3.1A12 12 0 0 0 12 24z"
          />
          <path
            fill="#FBBC05"
            d="M5.28 14.3A7.22 7.22 0 0 1 4.9 12c0-.8.14-1.58.38-2.3V6.6H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.4l3.99-3.1z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.6l3.99 3.1c.95-2.84 3.6-4.95 6.72-4.95z"
          />
        </svg>
        Continue with Google
      </button>

      <ModalDialog
        open={setupOpen}
        onClose={() => setSetupOpen(false)}
        title="Configure Google OAuth 2.0"
      >
        <div className="space-y-4 p-5 text-sm text-secondary">
          <p>
            Google OAuth API endpoints (both ID Token verification via{' '}
            <code className="rounded bg-subtle px-1.5 py-0.5 text-xs text-ink">
              google-auth-library
            </code>{' '}
            and server redirect flow) are already wired in Alap.
          </p>
          <p>To enable live Google sign-in locally, add your Google Cloud OAuth 2.0 Client ID:</p>
          <div className="space-y-2 rounded-xl border border-line bg-subtle p-3.5 font-mono text-xs text-ink">
            <div># backend/.env</div>
            <div>GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com</div>
            <div>GOOGLE_CLIENT_SECRET=your-client-secret</div>
            <div className="pt-2"># frontend/.env</div>
            <div>VITE_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com</div>
          </div>
          <p className="text-xs text-muted">
            Authorized JavaScript origin: <code>http://localhost:5173</code> • Authorized redirect
            URI: <code>http://localhost:5000/api/auth/google/callback</code>.
          </p>
        </div>
      </ModalDialog>
    </>
  );
}
