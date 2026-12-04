import dotenv from 'dotenv';
import mongoose from 'mongoose';

dotenv.config({ path: '.env' });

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
    // Add database name to connection string
    let mongoUri = process.env.MONGO_URI;
    if (!mongoUri.includes('/alap_social')) {
      mongoUri = mongoUri.replace('/?', '/alap_social?');
    }
    
    console.log('\n🔗 Connecting to MongoDB Atlas...');
    console.log('URI:', mongoUri.replace(/:[^:]*@/, ':****@'));
    
    await mongoose.connect(mongoUri);
    console.log('✅ Connected!\n');

    console.log('\n╔════════════════════════════════════════════════════════════╗');
    console.log('║           📊 ALAP DATABASE - সম্পূর্ণ ডেটা               ║');
    console.log('╚════════════════════════════════════════════════════════════╝\n');

    // Users
    const users = await User.find().select('-password');
    console.log('👥 USERS (' + users.length + '):');
    users.forEach((u, i) => {
      console.log(`\n  ${i + 1}. ${u.name} (@${u.username})`);
      console.log(`     Email: ${u.email}`);
      console.log(`     Bio: ${u.bio}`);
      console.log(`     Location: ${u.location}`);
      console.log(`     Friends: ${u.friends.length}`);
      console.log(`     Followers: ${u.followers.length}`);
    });

    // Posts
    const posts = await Post.find().populate('author', 'name username avatar');
    console.log('\n\n📝 POSTS (' + posts.length + '):');
    posts.forEach((p, i) => {
      console.log(`\n  ${i + 1}. by ${p.author?.name || 'Unknown'}`);
      console.log(`     Content: ${p.content?.substring(0, 80)}...`);
      console.log(`     Likes: ${p.reactions?.length || 0}`);
      console.log(`     Comments: ${p.comments?.length || 0}`);
    });

    // Groups
    const groups = await Group.find().populate('creator', 'name username');
    console.log('\n\n👥 GROUPS/CIRCLES (' + groups.length + '):');
    groups.forEach((g, i) => {
      console.log(`\n  ${i + 1}. ${g.name}`);
      console.log(`     Description: ${g.description?.substring(0, 60)}...`);
      console.log(`     Category: ${g.category}`);
      console.log(`     Members: ${g.members.length}`);
      console.log(`     Created by: ${g.creator?.name}`);
    });

    // Stories
    const stories = await Story.find().populate('author', 'name username avatar');
    console.log('\n\n📖 STORIES (' + stories.length + '):');
    stories.forEach((s, i) => {
      console.log(`\n  ${i + 1}. by ${s.author?.name || 'Unknown'}`);
      console.log(`     Caption: ${s.caption}`);
      console.log(`     Viewers: ${s.viewers?.length || 0}`);
    });

    // Events
    const events = await Event.find().populate('host', 'name username');
    console.log('\n\n📅 EVENTS (' + events.length + '):');
    events.forEach((e, i) => {
      console.log(`\n  ${i + 1}. ${e.title}`);
      console.log(`     Date: ${new Date(e.startsAt).toLocaleDateString()}`);
      console.log(`     Location: ${e.location}`);
      console.log(`     Host: ${e.host?.name}`);
      console.log(`     Going: ${e.going?.length || 0}`);
    });

    // Marketplace
    const listings = await Listing.find().populate('seller', 'name username');
    console.log('\n\n🛍️  MARKETPLACE LISTINGS (' + listings.length + '):');
    listings.forEach((l, i) => {
      console.log(`\n  ${i + 1}. ${l.title}`);
      console.log(`     Price: $${l.price}`);
      console.log(`     Condition: ${l.condition}`);
      console.log(`     Seller: ${l.seller?.name}`);
      console.log(`     Location: ${l.location}`);
    });

    // Conversations
    const conversations = await Conversation.find()
      .populate('participants', 'name username avatar')
      .populate('lastMessage');
    console.log('\n\n💬 CONVERSATIONS (' + conversations.length + '):');
    conversations.forEach((c, i) => {
      const names = c.participants?.map(p => p?.name).join(' & ') || 'Unknown';
      console.log(`\n  ${i + 1}. ${names}`);
      console.log(`     Last Message: ${c.lastMessage?.text?.substring(0, 50)}...`);
      console.log(`     Last Updated: ${new Date(c.lastMessageAt).toLocaleString()}`);
    });

    // Messages
    const messages = await Message.find().populate('sender', 'name username');
    console.log('\n\n✉️  MESSAGES (' + messages.length + '):');
    messages.forEach((m, i) => {
      console.log(`\n  ${i + 1}. from ${m.sender?.name || 'Unknown'}`);
      console.log(`     Text: ${m.text?.substring(0, 60)}...`);
      console.log(`     Read by: ${m.readBy?.length || 0}`);
    });

    // Notifications
    const notifications = await Notification.find()
      .populate('recipient', 'name username')
      .populate('actor', 'name username');
    console.log('\n\n🔔 NOTIFICATIONS (' + notifications.length + '):');
    notifications.forEach((n, i) => {
      console.log(`\n  ${i + 1}. ${n.type} from ${n.actor?.name || 'Unknown'}`);
      console.log(`     For: ${n.recipient?.name}`);
      console.log(`     Read: ${n.read ? 'Yes' : 'No'}`);
      console.log(`     Created: ${new Date(n.createdAt).toLocaleString()}`);
    });

    // Stats
    console.log('\n\n╔════════════════════════════════════════════════════════════╗');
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
