import { lazy, Suspense, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Navigate, Route, Routes } from 'react-router-dom';
import AlapLogo from './components/common/AlapLogo';
import ToastStack from './components/common/ToastStack';
import AppShell from './components/layout/AppShell';
import AuthPage from './pages/AuthPage';
import FeedPage from './pages/FeedPage';
import { registerAuthHandlers } from './services/api';
import { connectSocket, disconnectSocket } from './services/socket';
import { store } from './store';
import {
  clearSession,
  hydrateSession,
  setSessionFromRefresh,
} from './store/slices/authSlice';
import { fetchConversations } from './store/slices/chatSlice';
import {
  fetchBirthdays,
  fetchTrending,
  fetchUpcomingEvents,
} from './store/slices/discoverSlice';
import { fetchFriendsOverview } from './store/slices/friendsSlice';
import { fetchNotifications } from './store/slices/notificationsSlice';
import { applyAccentPalette, applyColorScheme, getStoredAccent, THEME_KEY } from './utils/theme';

// Route-level code splitting keeps the initial JS payload lean as the app grows
const EventsPage = lazy(() => import('./pages/EventsPage'));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'));
const FriendsPage = lazy(() => import('./pages/FriendsPage'));
const GoogleCallbackPage = lazy(() => import('./pages/GoogleCallbackPage'));
const GroupDetailPage = lazy(() => import('./pages/GroupDetailPage'));
const GroupsPage = lazy(() => import('./pages/GroupsPage'));
const HashtagPage = lazy(() => import('./pages/HashtagPage'));
const MarketplacePage = lazy(() => import('./pages/MarketplacePage'));
const MessagesPage = lazy(() => import('./pages/MessagesPage'));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage'));
const SavedPage = lazy(() => import('./pages/SavedPage'));
const SearchPage = lazy(() => import('./pages/SearchPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const VerifyEmailPage = lazy(() => import('./pages/VerifyEmailPage'));

function RouteLoader() {
  return (
    <div className="mx-auto max-w-3xl space-y-4 py-4">
      <div className="h-36 animate-pulse rounded-2xl border border-line bg-card" />
      <div className="h-48 animate-pulse rounded-2xl border border-line bg-card" />
    </div>
  );
}

function ProtectedRoute({ children }) {
  const { user, initialized } = useSelector((state) => state.auth);
  if (!initialized) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-canvas">
        <div className="flex flex-col items-center gap-3 text-xs font-medium text-muted">
          <AlapLogo size="lg" className="animate-pulse" />
          <span>Loading your space…</span>
        </div>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  const dispatch = useDispatch();
  const { user, accessToken } = useSelector((state) => state.auth);

  useEffect(() => {
    registerAuthHandlers({
      onRefresh: (payload) => dispatch(setSessionFromRefresh(payload)),
      onExpire: () => dispatch(clearSession()),
    });
    dispatch(hydrateSession());
  }, [dispatch]);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === THEME_KEY) {
        applyColorScheme(e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : 'system');
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    applyAccentPalette(user?.preferences?.accentColor || getStoredAccent());
  }, [user?.preferences?.accentColor]);

  useEffect(() => {
    if (user && accessToken) {
      connectSocket(accessToken, store);
      dispatch(fetchFriendsOverview());
      dispatch(fetchNotifications());
      dispatch(fetchConversations());
      dispatch(fetchTrending());
      dispatch(fetchBirthdays());
      dispatch(fetchUpcomingEvents());
    } else {
      disconnectSocket();
    }
  }, [user?._id, accessToken, dispatch]);

  return (
    <>
      <Suspense fallback={<RouteLoader />}>
        <Routes>
          {/* Public Auth Routes */}
          <Route path="/login" element={<AuthPage defaultMode="login" />} />
          <Route path="/register" element={<AuthPage defaultMode="register" />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/auth/google/callback" element={<GoogleCallbackPage />} />

          {/* Authenticated Minimal Social Shell */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <AppShell />
              </ProtectedRoute>
            }
          >
            <Route index element={<FeedPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="profile/:username" element={<ProfilePage />} />
            <Route path="friends" element={<FriendsPage />} />
            <Route path="messages" element={<MessagesPage />} />
            <Route path="groups" element={<GroupsPage />} />
            <Route path="groups/:slug" element={<GroupDetailPage />} />
            <Route path="events" element={<EventsPage />} />
            <Route path="hashtag/:tag" element={<HashtagPage />} />
            <Route path="marketplace" element={<MarketplacePage />} />
            <Route path="saved" element={<SavedPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="search" element={<SearchPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>

      <ToastStack />
    </>
  );
}
