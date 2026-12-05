const API_BASE =
  import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '/api' : 'http://localhost:5000/api');
const ASSET_BASE = API_BASE.replace(/\/api\/?$/, '');

export function resolveMediaUrl(url) {
  if (!url) return '';
  if (/^(https?:|data:|blob:)/i.test(url)) return url;
  if (url.startsWith('/')) return `${ASSET_BASE}${url}`;
  return `${ASSET_BASE}/${url}`;
}

export function formatRelativeTime(dateInput) {
  if (!dateInput) return '';
  const date = new Date(dateInput);
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));

  if (diffSec < 45) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h`;
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function formatDayLabel(dateInput) {
  const date = new Date(dateInput);
  const today = new Date();
  const startOf = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((startOf(today) - startOf(date)) / 86400000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return date.toLocaleDateString(undefined, {
    weekday: diffDays < 7 ? 'long' : undefined,
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== today.getFullYear() ? 'numeric' : undefined,
  });
}

export function formatClock(dateInput) {
  return new Date(dateInput).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

export function formatEventDate(dateInput) {
  return new Date(dateInput).toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatBirthday(dateInput) {
  if (!dateInput) return '';
  return new Date(dateInput).toLocaleDateString(undefined, {
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatCount(n = 0) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(n);
}

export function getInitials(name = '') {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || 'A'
  );
}

export const REACTIONS = [
  { type: 'like', emoji: '👍', label: 'Like', color: '#2563eb' },
  { type: 'love', emoji: '❤️', label: 'Love', color: '#e11d48' },
  { type: 'care', emoji: '🤗', label: 'Care', color: '#ea580c' },
  { type: 'haha', emoji: '😂', label: 'Haha', color: '#ca8a04' },
  { type: 'wow', emoji: '😮', label: 'Wow', color: '#7c3aed' },
  { type: 'sad', emoji: '😢', label: 'Sad', color: '#0284c7' },
];

export const REACTION_MAP = Object.fromEntries(REACTIONS.map((r) => [r.type, r]));

export const FEELINGS = [
  'Happy',
  'Inspired',
  'Grateful',
  'Celebrating',
  'Peaceful',
  'Focused',
  'Curious',
  'Traveling',
  'Listening to music',
  'Drinking coffee',
];

export const QUICK_EMOJIS = [
  '😀', '😂', '🥰', '😍', '🤩', '😎', '🤔', '😴',
  '🥳', '😭', '🙏', '👏', '🔥', '✨', '💯', '❤️',
  '👍', '🎉', '☕', '🌿', '📸', '🎵', '🌅', '🚀',
];

export const STORY_GRADIENTS = [
  'linear-gradient(135deg, #18181b 0%, #2563eb 100%)',
  'linear-gradient(135deg, #0f172a 0%, #0d9488 100%)',
  'linear-gradient(135deg, #292524 0%, #c2410c 60%, #f59e0b 100%)',
  'linear-gradient(135deg, #312e81 0%, #7c3aed 65%, #ec4899 100%)',
  'linear-gradient(135deg, #14532d 0%, #059669 100%)',
  'linear-gradient(135deg, #1f2937 0%, #4b5563 100%)',
];

export function describeNotification(n) {
  switch (n.type) {
    case 'friend_request':
      return 'sent you a friend request';
    case 'friend_accept':
      return 'accepted your friend request';
    case 'post_reaction':
      return `reacted ${REACTION_MAP[n.meta]?.emoji || '👍'} to your post`;
    case 'post_comment':
      return `commented on your post${n.meta ? `: "${n.meta}"` : ''}`;
    case 'comment_reply':
      return `replied to your comment${n.meta ? `: "${n.meta}"` : ''}`;
    case 'post_share':
      return 'shared your post';
    case 'group_join':
      return `joined ${n.group?.name || 'your circle'}`;
    case 'story_react':
      return `reacted ${n.meta || '❤️'} to your story`;
    case 'mention':
      return `mentioned you in a post${n.meta ? `: "${n.meta}"` : ''}`;
    case 'event_rsvp':
      return `is ${n.meta === 'going' ? 'going to' : 'interested in'} ${n.event?.title || 'your event'}`;
    case 'new_follower':
      return 'started following you';
    default:
      return 'interacted with you';
  }
}
