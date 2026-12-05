function isLocalUrl(url = '') {
  return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(url);
}

function isBrowserRemote() {
  return (
    typeof window !== 'undefined' &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1'
  );
}

export function getApiBaseUrl() {
  const configured = (import.meta.env.VITE_API_URL || '').trim();
  if (configured && !(isBrowserRemote() && isLocalUrl(configured))) {
    return configured.replace(/\/+$/, '');
  }
  return import.meta.env.PROD || isBrowserRemote() ? '/api' : 'http://localhost:5000/api';
}

export function getSocketBaseUrl() {
  const configured = (import.meta.env.VITE_SOCKET_URL || '').trim();
  if (configured && !(isBrowserRemote() && isLocalUrl(configured))) {
    return configured.replace(/\/+$/, '');
  }
  return (import.meta.env.PROD || isBrowserRemote()) && typeof window !== 'undefined'
    ? window.location.origin
    : 'http://localhost:5000';
}
