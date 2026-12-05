import { io } from 'socket.io-client';
import {
  markConversationReadLive,
  receiveLiveMessage,
  receiveMessageUpdate,
  setOnlineUsers,
  setTypingState,
  updateUserPresence,
} from '../store/slices/chatSlice';
import {
  fetchBirthdays,
  fetchTrending,
  fetchUpcomingEvents,
} from '../store/slices/discoverSlice';
import { fetchEvents } from '../store/slices/eventsSlice';
import { fetchFriendsOverview } from '../store/slices/friendsSlice';
import { pushLiveNotification } from '../store/slices/notificationsSlice';
import {
  applyLivePostDelete,
  applyLivePostUpdate,
  receiveLivePost,
} from '../store/slices/postsSlice';
import { fetchStories } from '../store/slices/storiesSlice';
import { addToast } from '../store/slices/uiSlice';
import { describeNotification } from '../utils/format';
import { emitLive } from '../utils/liveBus';

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL ||
  (import.meta.env.PROD && typeof window !== 'undefined'
    ? window.location.origin
    : 'http://localhost:5000');

let socket = null;
const debounceTimers = new Map();

function debounce(key, fn, wait = 500) {
  clearTimeout(debounceTimers.get(key));
  debounceTimers.set(key, setTimeout(fn, wait));
}

export function connectSocket(accessToken, store) {
  if (!accessToken) return null;

  if (socket) {
    socket.auth = { token: accessToken };
    if (!socket.connected) socket.connect();
    return socket;
  }

  socket = io(SOCKET_URL, {
    auth: { token: accessToken },
    withCredentials: true,
    transports: ['websocket', 'polling'],
  });

  const { dispatch, getState } = store;

  socket.on('presence:update', (userIds) => dispatch(setOnlineUsers(userIds)));
  socket.on('presence:changed', (payload) => dispatch(updateUserPresence(payload)));

  // Messenger
  socket.on('chat:message', ({ conversation, message }) => {
    const currentUserId = getState().auth.user?._id;
    dispatch(receiveLiveMessage({ conversation, message, currentUserId }));
  });
  socket.on('chat:message:updated', (payload) => dispatch(receiveMessageUpdate(payload)));
  socket.on('chat:typing', (payload) => dispatch(setTypingState(payload)));
  socket.on('chat:read', (payload) => dispatch(markConversationReadLive(payload)));

  // Live feed
  socket.on('post:new', (post) => {
    const { auth } = getState();
    dispatch(
      receiveLivePost({
        post,
        currentUserId: auth.user?._id,
        friendIds: (auth.user?.friends || []).map(String),
      })
    );
    emitLive('post:new', post);
    if (post.hashtags?.length) debounce('trending', () => dispatch(fetchTrending()), 800);
  });
  socket.on('post:updated', (post) => {
    dispatch(applyLivePostUpdate(post));
    emitLive('post:updated', post);
  });
  socket.on('post:deleted', ({ postId }) => {
    dispatch(applyLivePostDelete(postId));
    emitLive('post:deleted', { postId });
    debounce('trending', () => dispatch(fetchTrending()), 800);
  });

  // Stories & events refresh in place
  socket.on('story:changed', () => debounce('stories', () => dispatch(fetchStories()), 400));
  socket.on('event:changed', () =>
    debounce('events', () => {
      dispatch(fetchUpcomingEvents());
      dispatch(fetchEvents(getState().events.filter));
    }, 500)
  );

  // Notifications with live toasts and badge refreshes
  socket.on('notification:new', (notification) => {
    dispatch(pushLiveNotification(notification));
    dispatch(addToast(`${notification.actor?.name || 'Someone'} ${describeNotification(notification)}`));
    if (['friend_request', 'friend_accept'].includes(notification.type)) {
      dispatch(fetchFriendsOverview());
      if (notification.type === 'friend_accept') dispatch(fetchBirthdays());
    }
  });

  return socket;
}

export function getSocket() {
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
