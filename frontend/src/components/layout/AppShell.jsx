import {
  BadgeCheck,
  Bell,
  Bookmark,
  CalendarDays,
  Compass,
  Hash,
  Home,
  LogOut,
  Menu,
  MessageCircle,
  Moon,
  Search,
  Settings,
  ShoppingBag,
  Sun,
  User,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import useDismiss from '../../hooks/useDismiss';
import api from '../../services/api';
import { logoutUser } from '../../store/slices/authSlice';
import { addToast } from '../../store/slices/uiSlice';
import { getStoredScheme, getSystemScheme, toggleQuickScheme } from '../../utils/theme';
import AlapLogo from '../common/AlapLogo';
import Avatar from '../common/Avatar';
import ModalDialog from '../common/ModalDialog';
import RightSidebar from './RightSidebar';

function resolveRenderedScheme() {
  const stored = getStoredScheme();
  return stored === 'system' ? getSystemScheme() : stored;
}

function CountBadge({ count, tone = 'accent' }) {
  if (!count) return null;
  const toneClass = tone === 'danger' ? 'bg-danger text-white' : 'bg-accent text-accent-ink';
  return (
    <span
      className={`absolute -top-0.5 -right-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold ${toneClass}`}
    >
      {count > 9 ? '9+' : count}
    </span>
  );
}

export default function AppShell() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const user = useSelector((state) => state.auth.user);
  const unreadNotifs = useSelector((state) => state.notifications.unreadCount);
  const requestsCount = useSelector((state) => state.friends.receivedRequests.length);
  const onlineCount = useSelector((state) => state.chat.onlineUsers.length);
  const unreadMessages = useSelector((state) =>
    state.chat.conversations.reduce((acc, c) => acc + (c.unreadCount || 0), 0)
  );

  const [searchText, setSearchText] = useState('');
  const [quickResults, setQuickResults] = useState(null);
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [scheme, setScheme] = useState(resolveRenderedScheme);
  const menuRef = useRef(null);
  const searchRef = useRef(null);

  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const closeSearch = useCallback(() => setSearchFocused(false), []);
  useDismiss(menuRef, menuOpen, closeMenu);
  useDismiss(searchRef, searchFocused, closeSearch);

  useEffect(() => {
    const q = searchText.trim();
    if (q.length < 2) {
      setQuickResults(null);
      return undefined;
    }
    const timer = setTimeout(() => {
      api
        .get('/search/quick', { params: { q } })
        .then((res) => setQuickResults(res.data))
        .catch(() => {});
    }, 200);
    return () => clearTimeout(timer);
  }, [searchText]);

  useEffect(() => {
    setMenuOpen(false);
    setSheetOpen(false);
    setMobileSearchOpen(false);
  }, [location.pathname, location.search]);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchText.trim();
    if (!q) return;
    navigate(q.startsWith('#') ? `/hashtag/${encodeURIComponent(q.slice(1).toLowerCase())}` : `/search?q=${encodeURIComponent(q)}`);
  };

  const handleToggleTheme = () => {
    toggleQuickScheme();
    setScheme(resolveRenderedScheme());
  };

  const handleLogout = async () => {
    await dispatch(logoutUser());
    dispatch(addToast('Signed out of Alap'));
    navigate('/login');
  };

  const navItems = [
    { to: '/', label: 'Feed', icon: Home, end: true },
    { to: '/friends', label: 'Friends', icon: Users, badge: requestsCount },
    { to: '/messages', label: 'Messages', icon: MessageCircle, badge: unreadMessages },
    { to: '/groups', label: 'Circles', icon: Compass },
    { to: '/events', label: 'Events', icon: CalendarDays },
    { to: '/marketplace', label: 'Marketplace', icon: ShoppingBag },
    { to: '/saved', label: 'Saved', icon: Bookmark },
    { to: '/notifications', label: 'Notifications', icon: Bell, badge: unreadNotifs },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  const hideRightRail = ['/messages', '/profile', '/marketplace', '/events'].some((p) =>
    location.pathname.startsWith(p)
  );

  const ThemeIcon = scheme === 'dark' ? Sun : Moon;
  const themeLabel = scheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';

  const hasQuickHits =
    quickResults &&
    (quickResults.users?.length || quickResults.hashtags?.length || quickResults.groups?.length);

  const searchForm = (autoFocus = false) => (
    <div ref={autoFocus ? undefined : searchRef} className="relative w-full">
      <form onSubmit={handleSearch} role="search" className="relative w-full">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={searchText}
          autoFocus={autoFocus}
          onFocus={() => setSearchFocused(true)}
          onChange={(e) => setSearchText(e.target.value)}
          enterKeyHint="search"
          placeholder="Search people, #tags, circles…"
          aria-label="Search Alap"
          className="w-full rounded-full border border-line bg-subtle py-2 pr-4 pl-10 text-sm text-ink placeholder:text-muted transition focus:border-accent focus:bg-card focus:outline-none"
        />
      </form>

      {searchFocused && hasQuickHits && (
        <div className="animate-fade-up absolute top-12 right-0 left-0 z-40 overflow-hidden rounded-2xl border border-line bg-card p-2 shadow-lg">
          {quickResults.users?.length > 0 && (
            <div className="mb-1">
              <p className="px-2.5 py-1 text-[10px] font-semibold tracking-wider text-muted uppercase">
                People
              </p>
              {quickResults.users.map((u) => (
                <Link
                  key={u._id}
                  to={`/profile/${u.username}`}
                  onClick={() => {
                    setSearchFocused(false);
                    setSearchText('');
                  }}
                  className="flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-sm hover:bg-subtle"
                >
                  <Avatar user={u} size="xs" />
                  <span className="truncate font-medium text-ink">{u.name}</span>
                  {u.isVerified && <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-accent" />}
                  <span className="ml-auto truncate text-xs text-muted">@{u.username}</span>
                </Link>
              ))}
            </div>
          )}

          {quickResults.hashtags?.length > 0 && (
            <div className="mb-1">
              <p className="px-2.5 py-1 text-[10px] font-semibold tracking-wider text-muted uppercase">
                Hashtags
              </p>
              {quickResults.hashtags.map((h) => (
                <Link
                  key={h.tag}
                  to={`/hashtag/${encodeURIComponent(h.tag)}`}
                  onClick={() => {
                    setSearchFocused(false);
                    setSearchText('');
                  }}
                  className="flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-sm hover:bg-subtle"
                >
                  <Hash className="h-3.5 w-3.5 text-accent" />
                  <span className="font-medium text-ink">#{h.tag}</span>
                  <span className="ml-auto text-xs text-muted">{h.count} posts</span>
                </Link>
              ))}
            </div>
          )}

          {quickResults.groups?.length > 0 && (
            <div>
              <p className="px-2.5 py-1 text-[10px] font-semibold tracking-wider text-muted uppercase">
                Circles
              </p>
              {quickResults.groups.map((g) => (
                <Link
                  key={g._id}
                  to={`/groups/${g.slug}`}
                  onClick={() => {
                    setSearchFocused(false);
                    setSearchText('');
                  }}
                  className="flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-sm hover:bg-subtle"
                >
                  <Compass className="h-3.5 w-3.5 text-muted" />
                  <span className="truncate font-medium text-ink">{g.name}</span>
                  <span className="ml-auto text-xs text-muted">{g.membersCount} members</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-dvh bg-canvas text-ink">
      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b border-line bg-card/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1320px] items-center justify-between gap-3 px-3 sm:px-4">
          <Link
            to="/"
            className="flex shrink-0 items-center lg:w-56"
            aria-label="Alap home"
          >
            <AlapLogo size="md" hideWordmarkOnMobile />
          </Link>

          <div className="hidden max-w-md flex-1 sm:block">{searchForm()}</div>

          <div className="flex shrink-0 items-center justify-end gap-1 lg:w-56">
            <button
              type="button"
              onClick={() => setMobileSearchOpen((v) => !v)}
              aria-label={mobileSearchOpen ? 'Close search' : 'Open search'}
              aria-expanded={mobileSearchOpen}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-secondary transition hover:bg-subtle hover:text-ink sm:hidden"
            >
              {mobileSearchOpen ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
            </button>

            <Link
              to="/messages"
              aria-label={`Messages${unreadMessages ? `, ${unreadMessages} unread` : ''}`}
              className="relative hidden h-9 w-9 items-center justify-center rounded-full text-secondary transition hover:bg-subtle hover:text-ink sm:inline-flex"
            >
              <MessageCircle className="h-5 w-5" />
              <CountBadge count={unreadMessages} />
            </Link>

            <Link
              to="/notifications"
              aria-label={`Notifications${unreadNotifs ? `, ${unreadNotifs} unread` : ''}`}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-full text-secondary transition hover:bg-subtle hover:text-ink"
            >
              <Bell className="h-5 w-5" />
              <CountBadge count={unreadNotifs} tone="danger" />
            </Link>

            {user && (
              <div ref={menuRef} className="relative ml-1">
                <button
                  type="button"
                  onClick={() => {
                    setScheme(resolveRenderedScheme());
                    setMenuOpen((v) => !v);
                  }}
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  aria-label="Account menu"
                  className="flex items-center gap-2 rounded-full border border-line bg-card p-0.5 transition hover:bg-subtle sm:py-1 sm:pr-3 sm:pl-1"
                >
                  <Avatar user={user} size="xs" />
                  <span className="hidden max-w-24 truncate text-xs font-semibold text-ink sm:inline">
                    {user.name.split(' ')[0]}
                  </span>
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    className="animate-fade-up absolute top-11 right-0 z-40 w-64 rounded-2xl border border-line bg-card p-1.5 shadow-lg"
                  >
                    <Link
                      role="menuitem"
                      to={`/profile/${user.username}`}
                      className="flex items-center gap-3 rounded-xl p-2.5 hover:bg-subtle"
                    >
                      <Avatar user={user} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
                        <p className="truncate text-xs text-muted">View your profile</p>
                      </div>
                    </Link>
                    <div className="my-1 border-t border-line" />
                    <Link
                      role="menuitem"
                      to="/settings"
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-ink hover:bg-subtle"
                    >
                      <Settings className="h-4 w-4 text-muted" /> Settings & privacy
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleToggleTheme}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-ink hover:bg-subtle"
                    >
                      <ThemeIcon className="h-4 w-4 text-muted" /> {themeLabel}
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-danger hover:bg-danger-soft"
                    >
                      <LogOut className="h-4 w-4" /> Sign out
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {mobileSearchOpen && (
          <div className="animate-fade-up border-t border-line px-3 py-2.5 sm:hidden">
            {searchForm(true)}
          </div>
        )}
      </header>

      <div className="mx-auto flex max-w-[1320px] gap-5 px-3 pt-4 pb-24 sm:px-4 md:pt-5 md:pb-10 lg:gap-6">
        {/* Left rail: icons on tablet, full labels on desktop */}
        <nav
          aria-label="Primary navigation"
          className="sticky top-[4.5rem] hidden h-[calc(100dvh-5.5rem)] w-14 shrink-0 flex-col justify-between pb-4 md:flex lg:w-56"
        >
          <div className="space-y-1">
            {navItems.map(({ to, label, icon: Icon, badge, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                title={label}
                className={({ isActive }) =>
                  `relative flex items-center justify-center rounded-xl py-2.5 text-sm font-medium transition lg:justify-between lg:px-3.5 ${
                    isActive
                      ? 'bg-card font-semibold text-ink shadow-xs ring-1 ring-line'
                      : 'text-secondary hover:bg-subtle hover:text-ink'
                  }`
                }
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-[18px] w-[18px]" />
                  <span className="hidden lg:inline">{label}</span>
                </span>
                {badge > 0 && (
                  <>
                    <span className="hidden h-5 min-w-5 items-center justify-center rounded-full bg-accent-soft px-1.5 text-[11px] font-bold text-accent lg:inline-flex">
                      {badge > 99 ? '99+' : badge}
                    </span>
                    <span className="absolute top-2 right-2.5 h-2 w-2 rounded-full bg-accent lg:hidden" />
                  </>
                )}
              </NavLink>
            ))}
          </div>

          {user && (
            <div className="space-y-1 border-t border-line pt-3">
              <Link
                to={`/profile/${user.username}`}
                title="Your profile"
                className="flex items-center justify-center gap-2.5 rounded-xl p-2 transition hover:bg-subtle lg:justify-start"
              >
                <Avatar user={user} size="sm" />
                <div className="hidden min-w-0 flex-1 lg:block">
                  <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
                  <p className="truncate text-xs text-muted">
                    {onlineCount > 0 ? `${onlineCount} online now` : `@${user.username}`}
                  </p>
                </div>
              </Link>
            </div>
          )}
        </nav>

        <main className="min-w-0 flex-1">
          <Outlet />
        </main>

        {!hideRightRail && <RightSidebar />}
      </div>

      {/* Mobile bottom tab bar */}
      <nav
        aria-label="Mobile navigation"
        className="pb-safe fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-card/95 pt-1.5 backdrop-blur-md md:hidden"
      >
        {[
          { to: '/', label: 'Feed', icon: Home, end: true },
          { to: '/friends', label: 'Friends', icon: Users, badge: requestsCount },
          { to: '/messages', label: 'Chats', icon: MessageCircle, badge: unreadMessages },
          { to: '/events', label: 'Events', icon: CalendarDays },
        ].map(({ to, label, icon: Icon, badge, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `relative flex flex-col items-center gap-0.5 py-1 text-[11px] font-medium ${
                isActive ? 'text-accent' : 'text-muted'
              }`
            }
          >
            <span className="relative">
              <Icon className="h-5 w-5" />
              <CountBadge count={badge} />
            </span>
            <span>{label}</span>
          </NavLink>
        ))}
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          aria-label="Open menu"
          className="flex flex-col items-center gap-0.5 py-1 text-[11px] font-medium text-muted"
        >
          <Menu className="h-5 w-5" />
          <span>Menu</span>
        </button>
      </nav>

      {/* Mobile menu sheet */}
      <ModalDialog open={sheetOpen} onClose={() => setSheetOpen(false)} title="Menu" size="sheet">
        {user && (
          <div className="space-y-4 p-4">
            <Link
              to={`/profile/${user.username}`}
              className="flex items-center gap-3 rounded-2xl border border-line bg-canvas p-3"
            >
              <Avatar user={user} size="md" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
                <p className="truncate text-xs text-muted">See your profile</p>
              </div>
              <User className="ml-auto h-4 w-4 text-muted" />
            </Link>

            <div className="grid grid-cols-2 gap-2">
              {navItems
                .filter((item) => !['/', '/friends', '/messages', '/events'].includes(item.to))
                .map(({ to, label, icon: Icon, badge }) => (
                  <Link
                    key={to}
                    to={to}
                    className="relative flex items-center gap-2.5 rounded-2xl border border-line bg-card p-3 text-sm font-medium text-ink transition hover:bg-subtle"
                  >
                    <Icon className="h-4 w-4 text-accent" />
                    {label}
                    {badge > 0 && (
                      <span className="ml-auto rounded-full bg-accent-soft px-1.5 text-[11px] font-bold text-accent">
                        {badge}
                      </span>
                    )}
                  </Link>
                ))}
            </div>

            <div className="space-y-1 border-t border-line pt-3">
              <button
                type="button"
                onClick={handleToggleTheme}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm text-ink hover:bg-subtle"
              >
                <ThemeIcon className="h-4 w-4 text-muted" /> {themeLabel}
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm text-danger hover:bg-danger-soft"
              >
                <LogOut className="h-4 w-4" /> Sign out
              </button>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
}
