import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import AlapLogo from '../components/common/AlapLogo';
import { hydrateSession } from '../store/slices/authSlice';

export default function GoogleCallbackPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    dispatch(hydrateSession()).then((res) => {
      if (hydrateSession.fulfilled.match(res)) {
        navigate('/', { replace: true });
      } else {
        navigate('/login?oauthError=session_failed', { replace: true });
      }
    });
  }, [dispatch, navigate]);

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-canvas text-sm text-muted">
      <AlapLogo size="lg" className="animate-pulse" />
      <span>Completing Google sign-in…</span>
    </div>
  );
}
