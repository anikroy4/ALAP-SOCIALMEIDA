import { useSyncExternalStore } from 'react';
import { formatRelativeTime } from '../../utils/format';

// One shared ticker keeps every relative timestamp fresh without per-component intervals
let now = Date.now();
const listeners = new Set();
let timer = null;

function subscribe(callback) {
  listeners.add(callback);
  if (!timer) {
    timer = setInterval(() => {
      now = Date.now();
      listeners.forEach((listener) => listener());
    }, 30000);
  }
  return () => {
    listeners.delete(callback);
    if (listeners.size === 0 && timer) {
      clearInterval(timer);
      timer = null;
    }
  };
}

function getSnapshot() {
  return now;
}

export function useNow() {
  return useSyncExternalStore(subscribe, getSnapshot);
}

export default function TimeAgo({ date, className = '' }) {
  useNow();
  if (!date) return null;
  const parsed = new Date(date);
  return (
    <time dateTime={parsed.toISOString()} title={parsed.toLocaleString()} className={className}>
      {formatRelativeTime(parsed)}
    </time>
  );
}
