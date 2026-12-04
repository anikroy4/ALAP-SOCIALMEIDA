import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '.env') });

// Import models
import User from './src/models/User.js';
import Post from './src/models/Post.js';
import Group from './src/models/Group.js';
import Story from './src/models/Story.js';
import Event from './src/models/Event.js';
import Listing from './src/models/Listing.js';
import Message from './src/models/Message.js';
import Conversation from './src/models/Conversation.js';
import Notification from './src/models/Notification.js';

async function showAllData() {
  try {
    // Use in-memory MongoDB
    await mongoose.connect('mongodb://127.0.0.1:27017/alap_social_test', {
      serverSelectionTimeoutMS: 5000,
    });

    console.log('\n╔════════════════════════════════════════════════════════════╗');
    console.log('║           📊 ALAP DATABASE - সম্পূর্ণ ডেটা               ║');
    console.log('╚════════════════════════════════════════════════════════════╝\n');

    // Users
    const users = await User.find().select('-password');
    console.log('👥 USERS (' + users.length + '):');
    console.log(JSON.stringify(users, null, 2));

    // Posts
    const posts = await Post.find().populate('author', 'name username avatar');
    console.log('\n📝 POSTS (' + posts.length + '):');
    console.log(JSON.stringify(posts, null, 2));

    // Groups
    const groups = await Group.find().populate('creator', 'name username');
    console.log('\n👥 GROUPS/CIRCLES (' + groups.length + '):');
    console.log(JSON.stringify(groups, null, 2));

    // Stories
    const stories = await Story.find().populate('author', 'name username avatar');
    console.log('\n📖 STORIES (' + stories.length + '):');
    console.log(JSON.stringify(stories, null, 2));

    // Events
    const events = await Event.find().populate('host', 'name username');
    console.log('\n📅 EVENTS (' + events.length + '):');
    console.log(JSON.stringify(events, null, 2));

    // Marketplace Listings
    const listings = await Listing.find().populate('seller', 'name username');
    console.log('\n🛍️  MARKETPLACE LISTINGS (' + listings.length + '):');
    console.log(JSON.stringify(listings, null, 2));

    // Conversations
    const conversations = await Conversation.find()
      .populate('participants', 'name username avatar')
      .populate('lastMessage');
    console.log('\n💬 CONVERSATIONS (' + conversations.length + '):');
    console.log(JSON.stringify(conversations, null, 2));

    // Messages
    const messages = await Message.find().populate('sender', 'name username');
    console.log('\n✉️  MESSAGES (' + messages.length + '):');
    console.log(JSON.stringify(messages, null, 2));

    // Notifications
    const notifications = await Notification.find()
      .populate('recipient', 'name username')
      .populate('actor', 'name username');
    console.log('\n🔔 NOTIFICATIONS (' + notifications.length + '):');
    console.log(JSON.stringify(notifications, null, 2));

    // Stats
    console.log('\n╔════════════════════════════════════════════════════════════╗');
    console.log('║                    📈 সামগ্রিক তথ্য                       ║');
    console.log('╚════════════════════════════════════════════════════════════╝\n');
    console.log('✓ Total Users:', users.length);
    console.log('✓ Total Posts:', posts.length);
    console.log('✓ Total Groups:', groups.length);
    console.log('✓ Total Stories:', stories.length);
    console.log('✓ Total Events:', events.length);
    console.log('✓ Total Marketplace Listings:', listings.length);
    console.log('✓ Total Conversations:', conversations.length);
    console.log('✓ Total Messages:', messages.length);
    console.log('✓ Total Notifications:', notifications.length);

    console.log('\n✅ ডেমো ইউজার লগইন:');
    console.log('📧 Email: anika@alap.social');
    console.log('🔑 Password: Password123!');

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

showAllData();
