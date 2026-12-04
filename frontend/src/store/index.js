import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import chatReducer from './slices/chatSlice';
import discoverReducer from './slices/discoverSlice';
import eventsReducer from './slices/eventsSlice';
import friendsReducer from './slices/friendsSlice';
import groupsReducer from './slices/groupsSlice';
import marketplaceReducer from './slices/marketplaceSlice';
import notificationsReducer from './slices/notificationsSlice';
import postsReducer from './slices/postsSlice';
import storiesReducer from './slices/storiesSlice';
import uiReducer from './slices/uiSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    posts: postsReducer,
    stories: storiesReducer,
    friends: friendsReducer,
    chat: chatReducer,
    notifications: notificationsReducer,
    groups: groupsReducer,
    marketplace: marketplaceReducer,
    events: eventsReducer,
    discover: discoverReducer,
    ui: uiReducer,
  },
});
