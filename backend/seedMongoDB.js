#!/usr/bin/env node
/**
 * MongoDB Atlas Database Seeding Script
 * এই স্ক্রিপ্ট MongoDB Atlas এ ডেটা যোগ করে
 * 
 * Usage: node seedMongoDB.js
 */

import dotenv from 'dotenv';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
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

const DEMO_PASSWORD = 'Password123!';

async function seedDatabase() {
  try {
    // ✅ MongoDB URI থিক করুন
    let mongoUri = process.env.MONGO_URI;
    if (!mongoUri) {
      throw new Error('MONGO_URI not found in .env');
    }

    // Database name যোগ করুন if not present
    if (!mongoUri.includes('/alap_social')) {
      mongoUri = mongoUri.replace('/?', '/alap_social?');
      mongoUri = mongoUri.replace('?', '/alap_social?');
    }

    console.log('\n╔════════════════════════════════════════════════════════════╗');
    console.log('║      🌱 MongoDB Atlas Database Seeding Script             ║');
    console.log('╚════════════════════════════════════════════════════════════╝\n');

    console.log('🔗 Connecting to MongoDB Atlas...');
    console.log('   URI:', mongoUri.replace(/:[^:]*@/, ':****@'));

    // Connect with timeout
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
    });
    console.log('✅ Connected to MongoDB Atlas!\n');

    // ✅ Clear existing data
    console.log('🗑️  Clearing existing data...');
    await Promise.all([
      User.deleteMany({}),
      Post.deleteMany({}),
      Group.deleteMany({}),
      Story.deleteMany({}),
      Event.deleteMany({}),
      Listing.deleteMany({}),
      Conversation.deleteMany({}),
      Message.deleteMany({}),
      Notification.deleteMany({}),
    ]);
    console.log('✅ Cleared!\n');

    // ✅ Create Users
    console.log('👥 Creating 6 demo users...');
    const usersData = [
      {
        name: 'Anika Rahman',
        username: 'anika.rahman',
        email: 'anika@alap.social',
        password: DEMO_PASSWORD,
        isVerified: true,
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
        bio: 'Product designer & minimalist. Brewing coffee & documenting calm corners of Dhaka.',
        work: 'Lead Product Designer at Studio Alap',
        location: 'Dhaka, Bangladesh',
      },
      {
        name: 'Farhan Kabir',
        username: 'farhan.kabir',
        email: 'farhan@alap.social',
        password: DEMO_PASSWORD,
        isVerified: true,
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
        bio: 'Full-stack MERN engineer & mechanical keyboard tinkerer.',
        work: 'Staff Engineer at CloudCraft',
        location: 'Dhaka, Bangladesh',
      },
      {
        name: 'Maya Lin',
        username: 'maya.lin',
        email: 'maya@alap.social',
        password: DEMO_PASSWORD,
        isVerified: true,
        avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=300&q=80',
        bio: 'Editorial photographer & ceramicist. Shooting 35mm film.',
        work: 'Visual Storyteller at Northlight',
        location: 'Seattle, USA',
      },
      {
        name: 'Tariq Hassan',
        username: 'tariq.hassan',
        email: 'tariq@alap.social',
        password: DEMO_PASSWORD,
        isVerified: true,
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80',
        bio: 'Specialty coffee roaster & founder of Sunday Supper Club.',
        work: 'Founder at Kora Roasters',
        location: 'London, UK',
      },
      {
        name: 'Nadia Chowdhury',
        username: 'nadia.c',
        email: 'nadia@alap.social',
        password: DEMO_PASSWORD,
        isVerified: true,
        avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=300&q=80',
        bio: 'AI researcher & urban gardener.',
        work: 'Research Scientist at OpenLab',
        location: 'Toronto, Canada',
      },
      {
        name: 'Rafiul Islam',
        username: 'rafiul.islam',
        email: 'rafiul@alap.social',
        password: DEMO_PASSWORD,
        isVerified: true,
        avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=300&q=80',
        bio: 'Indie filmmaker & acoustic guitarist.',
        work: 'Director at Monsoon Frames',
        location: 'Dhaka, Bangladesh',
      },
    ];

    const users = await User.insertMany(usersData);
    const [anika, farhan, maya, tariq, nadia, rafiul] = users;
    console.log(`✅ Created ${users.length} users\n`);

    // ✅ Create Groups
    console.log('👥 Creating 3 groups...');
    const groups = await Group.insertMany([
      {
        name: 'Minimalist Design & Calm Tech',
        slug: 'minimalist-design',
        description: 'A circle for designers building uncluttered software.',
        category: 'Design',
        privacy: 'public',
        creator: anika._id,
        admins: [anika._id],
        members: [anika._id, farhan._id, maya._id],
      },
      {
        name: 'MERN Builders Club',
        slug: 'mern-builders',
        description: 'MongoDB, Express, React, Node patterns & system architecture.',
        category: 'Technology',
        privacy: 'public',
        creator: farhan._id,
        admins: [farhan._id],
        members: [farhan._id, anika._id, rafiul._id],
      },
      {
        name: 'Analog & Film Walkers',
        slug: 'analog-film',
        description: '35mm street photography & darkroom notes.',
        category: 'Photography',
        privacy: 'public',
        creator: maya._id,
        admins: [maya._id],
        members: [maya._id, tariq._id],
      },
    ]);
    console.log(`✅ Created ${groups.length} groups\n`);

    // ✅ Create Posts
    console.log('📝 Creating 4 posts...');
    const now = Date.now();
    const posts = await Post.insertMany([
      {
        author: maya._id,
        content: 'Golden hour over the Pacific Northwest. Light bends across wet cedar. 📸 #filmphotography',
        media: [{ url: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1200&q=80', type: 'image' }],
        feeling: 'Peaceful',
        location: 'Olympic Peninsula, WA',
        privacy: 'public',
        reactions: [
          { user: anika._id, type: 'love' },
          { user: farhan._id, type: 'wow' },
        ],
        createdAt: new Date(now - 1000 * 60 * 42),
      },
      {
        author: farhan._id,
        content: 'What single choice improved your developer velocity the most this year? #mern #webdev',
        feeling: 'Curious',
        privacy: 'public',
        poll: {
          question: 'Biggest productivity unlock?',
          options: [
            { label: 'Tailwind CSS v4', votes: [anika._id, farhan._id] },
            { label: 'Redux Toolkit', votes: [tariq._id] },
            { label: 'Socket.IO real-time events', votes: [nadia._id] },
          ],
        },
        createdAt: new Date(now - 1000 * 60 * 115),
      },
      {
        author: anika._id,
        content: 'Rearranged studio desk this morning. Warm linen, one mug, north light. Calm spaces produce calmer work. ✨ #minimalism',
        media: [{ url: 'https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=1200&q=80', type: 'image' }],
        feeling: 'Inspired',
        privacy: 'public',
        group: groups[0]._id,
        reactions: [
          { user: maya._id, type: 'love' },
          { user: farhan._id, type: 'like' },
          { user: tariq._id, type: 'love' },
        ],
        createdAt: new Date(now - 1000 * 60 * 240),
      },
      {
        author: tariq._id,
        content: 'Freshly roasted Ethiopian Yirgacheffe at the bar this Friday. Bright jasmine, bergamot & crisp peach. ☕ #coffee',
        media: [{ url: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1200&q=80', type: 'image' }],
        feeling: 'Celebrating',
        privacy: 'public',
        reactions: [{ user: anika._id, type: 'love' }],
        createdAt: new Date(now - 1000 * 60 * 390),
      },
    ]);
    console.log(`✅ Created ${posts.length} posts\n`);

    // ✅ Create Stories
    console.log('📖 Creating 4 stories...');
    await Story.insertMany([
      {
        author: anika._id,
        caption: 'Morning pour-over & sketching layouts',
        mediaUrl: 'https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=800&q=80',
      },
      {
        author: farhan._id,
        caption: 'Shipping clean code at 2 AM 🎉',
        background: 'linear-gradient(135deg, #0f172a 0%, #1d4ed8 55%)',
      },
      {
        author: maya._id,
        caption: 'Fresh film contact sheets drying',
        mediaUrl: 'https://images.unsplash.com/photo-1452587925148-ce544e77e70d?auto=format&fit=crop&w=800&q=80',
      },
      {
        author: tariq._id,
        caption: 'Friday cupping session starts at 4 PM ☕',
        background: 'linear-gradient(135deg, #292524 0%, #9a3412 60%)',
      },
    ]);
    console.log('✅ Created 4 stories\n');

    // ✅ Create Events
    console.log('📅 Creating 4 events...');
    const at = (days, hour) => {
      const d = new Date();
      d.setDate(d.getDate() + days);
      d.setHours(hour, 0, 0, 0);
      return d;
    };
    await Event.insertMany([
      {
        title: 'Calm Tech Design Meetup',
        description: 'Evening talks on building humane software.',
        category: 'Design',
        startsAt: at(2, 18),
        endsAt: at(2, 21),
        location: 'Studio Alap, Dhaka',
        host: anika._id,
        going: [anika._id, farhan._id],
      },
      {
        title: 'MERN Builders Live Hack Night',
        description: 'Pair up & ship features in 3 hours.',
        category: 'Technology',
        startsAt: at(6, 20),
        endsAt: at(6, 23),
        isOnline: true,
        location: 'Online',
        host: farhan._id,
        going: [farhan._id],
      },
      {
        title: 'Sunrise Film Photo Walk',
        description: 'Slow 35mm walk around the lake.',
        category: 'Photography',
        startsAt: at(12, 6),
        endsAt: at(12, 9),
        location: 'Lake, Dhaka',
        host: maya._id,
        going: [maya._id, tariq._id],
      },
      {
        title: 'Sunday Supper Club',
        description: 'Jazz records, coffee & good conversation.',
        category: 'Social',
        startsAt: at(10, 19),
        endsAt: at(10, 22),
        location: 'Kora Roasters, London',
        host: tariq._id,
        going: [tariq._id, anika._id],
      },
    ]);
    console.log('✅ Created 4 events\n');

    // ✅ Create Marketplace Listings
    console.log('🛍️  Creating 4 marketplace listings...');
    await Listing.insertMany([
      {
        seller: farhan._id,
        title: 'Keychron Q1 Pro Mechanical Keyboard',
        description: 'CNC aluminum, tactile switches, PBT keycaps. Barely used.',
        price: 165,
        category: 'Electronics',
        condition: 'Like New',
        location: 'Dhaka',
        images: ['https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=900&q=80'],
      },
      {
        seller: maya._id,
        title: 'Olympus OM-1 35mm Film Camera',
        description: 'Clean viewfinder, light seals replaced. Perfect for street photography.',
        price: 290,
        category: 'Electronics',
        condition: 'Good',
        location: 'Seattle, WA',
        images: ['https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=900&q=80'],
      },
      {
        seller: tariq._id,
        title: 'Minimalist Solid Oak Desk',
        description: 'Scandinavian style, hidden cable tray. 140cm x 70cm.',
        price: 340,
        category: 'Furniture',
        condition: 'Like New',
        location: 'London',
        images: ['https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=900&q=80'],
      },
      {
        seller: nadia._id,
        title: 'Design Books Bundle',
        description: 'Design of Everyday Things + Grid Systems. Hardcover, pristine.',
        price: 45,
        category: 'Books',
        condition: 'New',
        location: 'Toronto',
        images: ['https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80'],
      },
    ]);
    console.log('✅ Created 4 listings\n');

    // ✅ Create Conversations & Messages
    console.log('💬 Creating conversations & messages...');
    const convo1 = await Conversation.create({
      participants: [anika._id, farhan._id],
    });
    const msg1 = await Message.create({
      conversation: convo1._id,
      sender: farhan._id,
      text: 'Hey Anika! Your studio desk post looks amazing.',
      readBy: [farhan._id, anika._id],
      createdAt: new Date(now - 1000 * 60 * 35),
    });
    const msg2 = await Message.create({
      conversation: convo1._id,
      sender: anika._id,
      text: 'Thanks! Are we still on for coffee review later?',
      readBy: [anika._id, farhan._id],
      createdAt: new Date(now - 1000 * 60 * 28),
    });
    convo1.lastMessage = msg2._id;
    convo1.lastMessageAt = msg2.createdAt;
    await convo1.save();

    const convo2 = await Conversation.create({
      participants: [anika._id, maya._id],
    });
    const msgMaya = await Message.create({
      conversation: convo2._id,
      sender: maya._id,
      text: 'Sending the forest prints this weekend!',
      readBy: [maya._id],
      createdAt: new Date(now - 1000 * 60 * 65),
    });
    convo2.lastMessage = msgMaya._id;
    convo2.lastMessageAt = msgMaya.createdAt;
    await convo2.save();

    console.log('✅ Created 2 conversations with 3 messages\n');

    // ✅ Create Notifications
    console.log('🔔 Creating notifications...');
    await Notification.insertMany([
      {
        recipient: anika._id,
        actor: nadia._id,
        type: 'friend_request',
        read: false,
        createdAt: new Date(now - 1000 * 60 * 18),
      },
      {
        recipient: anika._id,
        actor: farhan._id,
        type: 'post_comment',
        post: posts[2]._id,
        read: true,
        createdAt: new Date(now - 1000 * 60 * 180),
      },
      {
        recipient: anika._id,
        actor: tariq._id,
        type: 'post_reaction',
        post: posts[2]._id,
        meta: 'love',
        read: true,
        createdAt: new Date(now - 1000 * 60 * 200),
      },
    ]);
    console.log('✅ Created 3 notifications\n');

    // ✅ Update User Relationships
    console.log('🔗 Setting up user relationships...');
    anika.friends = [farhan._id, maya._id, tariq._id];
    anika.following = [farhan._id, maya._id, tariq._id];
    anika.followers = [farhan._id, maya._id, tariq._id, nadia._id];
    anika.savedPosts = [posts[0]._id];
    await anika.save();

    farhan.friends = [anika._id, maya._id, rafiul._id];
    farhan.following = [anika._id, maya._id, rafiul._id];
    farhan.followers = [anika._id, maya._id];
    await farhan.save();

    maya.friends = [anika._id, farhan._id, tariq._id, nadia._id];
    maya.following = [anika._id, farhan._id, tariq._id];
    maya.followers = [anika._id, farhan._id, tariq._id];
    await maya.save();

    console.log('✅ User relationships set\n');

    // ✅ Display Summary
    console.log('╔════════════════════════════════════════════════════════════╗');
    console.log('║                  ✅ SEEDING COMPLETE!                      ║');
    console.log('╚════════════════════════════════════════════════════════════╝\n');

    const stats = {
      '👥 Users': 6,
      '📝 Posts': 4,
      '👥 Groups': 3,
      '📖 Stories': 4,
      '📅 Events': 4,
      '🛍️  Listings': 4,
      '💬 Conversations': 2,
      '✉️  Messages': 3,
      '🔔 Notifications': 3,
    };

    Object.entries(stats).forEach(([key, value]) => {
      console.log(`${key.padEnd(20)} ${value}`);
    });

    console.log('\n✅ Demo Login Credentials:');
    console.log('📧 Email: anika@alap.social');
    console.log('🔑 Password: Password123!\n');

    console.log('🌐 You can also login with:');
    console.log('   - farhan@alap.social');
    console.log('   - maya@alap.social');
    console.log('   - tariq@alap.social');
    console.log('   - nadia@alap.social');
    console.log('   - rafiul@alap.social\n');

    await mongoose.disconnect();
    console.log('✅ Disconnected from MongoDB Atlas\n');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Error:', error.message);
    if (error.message.includes('connection refused')) {
      console.log('\n💡 Tip: Check if your MongoDB Atlas:');
      console.log('   1. Cluster is active');
      console.log('   2. IP whitelist includes your computer (allow 0.0.0.0/0)');
      console.log('   3. Username & password are correct');
    }
    process.exit(1);
  }
}

// Run seeding
seedDatabase();
