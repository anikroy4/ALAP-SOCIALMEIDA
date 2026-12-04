import Conversation from '../models/Conversation.js';
import Event from '../models/Event.js';
import Group from '../models/Group.js';
import Listing from '../models/Listing.js';
import Message from '../models/Message.js';
import Notification from '../models/Notification.js';
import Post from '../models/Post.js';
import Story from '../models/Story.js';
import User from '../models/User.js';

const DEMO_PASSWORD = 'Password123!';

export async function seedDatabaseIfEmpty() {
  const count = await User.countDocuments();
  if (count > 0) return false;

  console.log('[Seed] Populating initial Alap community data...');

  const usersData = [
    {
      name: 'Anika Rahman',
      username: 'anika.rahman',
      email: 'anika@alap.social',
      password: DEMO_PASSWORD,
      isVerified: true,
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
      coverPhoto: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1400&q=80',
      bio: 'Product designer & minimalist architecture lover. Brewing pour-over coffee and documenting calm corners of Dhaka.',
      work: 'Lead Product Designer at Studio Alap',
      education: 'BUET — Architecture',
      location: 'Dhaka, Bangladesh',
      hometown: 'Sylhet',
      website: 'https://alap.social/anika',
      relationship: 'In a relationship',
    },
    {
      name: 'Farhan Kabir',
      username: 'farhan.kabir',
      email: 'farhan@alap.social',
      password: DEMO_PASSWORD,
      isVerified: true,
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
      coverPhoto: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1400&q=80',
      bio: 'Full-stack MERN engineer, mechanical keyboard tinkerer, and weekend trail cyclist.',
      work: 'Staff Engineer at CloudCraft',
      education: 'University of Dhaka — CSE',
      location: 'Dhaka, Bangladesh',
      hometown: 'Chattogram',
      website: 'https://farhan.dev',
      relationship: 'Single',
    },
    {
      name: 'Maya Lin',
      username: 'maya.lin',
      email: 'maya@alap.social',
      password: DEMO_PASSWORD,
      isVerified: true,
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=300&q=80',
      coverPhoto: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1400&q=80',
      bio: 'Editorial photographer & ceramicist. Shooting 35mm film and sharing quiet visual diaries.',
      work: 'Visual Storyteller at Northlight',
      education: 'RISD — Photography',
      location: 'Seattle, USA',
      hometown: 'Portland',
      relationship: 'Married',
    },
    {
      name: 'Tariq Hassan',
      username: 'tariq.hassan',
      email: 'tariq@alap.social',
      password: DEMO_PASSWORD,
      isVerified: true,
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80',
      coverPhoto: 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1400&q=80',
      bio: 'Specialty coffee roaster, jazz vinyl collector, and founder of Sunday Supper Club.',
      work: 'Founder at Kora Roasters',
      education: 'North South University',
      location: 'London, UK',
      hometown: 'Dhaka',
      relationship: 'Single',
    },
    {
      name: 'Nadia Chowdhury',
      username: 'nadia.c',
      email: 'nadia@alap.social',
      password: DEMO_PASSWORD,
      isVerified: true,
      avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=300&q=80',
      coverPhoto: 'https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=1400&q=80',
      bio: 'AI researcher & urban gardener. Building human-centered tools that respect attention.',
      work: 'Research Scientist at OpenLab',
      education: 'University of Toronto',
      location: 'Toronto, Canada',
      hometown: 'Rajshahi',
      relationship: 'Engaged',
    },
    {
      name: 'Rafiul Islam',
      username: 'rafiul.islam',
      email: 'rafiul@alap.social',
      password: DEMO_PASSWORD,
      isVerified: true,
      avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=300&q=80',
      coverPhoto: 'https://images.unsplash.com/photo-1493246507139-91e8fad9978e?auto=format&fit=crop&w=1400&q=80',
      bio: 'Indie filmmaker & acoustic guitarist. Always down for rooftop jam sessions.',
      work: 'Director at Monsoon Frames',
      education: 'BRAC University',
      location: 'Dhaka, Bangladesh',
      hometown: 'Khulna',
      relationship: 'Single',
    },
  ];

  const users = [];
  for (const data of usersData) {
    users.push(await User.create(data));
  }

  const [anika, farhan, maya, tariq, nadia, rafiul] = users;

  // Friendships for Anika (default demo user)
  // Anika <-> Farhan, Maya, Tariq are friends
  // Nadia sent Anika a friend request (so Requests badge has a live request to accept!)
  // Rafiul is a suggested friend
  anika.friends = [farhan._id, maya._id, tariq._id];
  anika.friendRequestsReceived = [nadia._id];
  anika.following = [farhan._id, maya._id, tariq._id];
  anika.followers = [farhan._id, maya._id, tariq._id, nadia._id];

  farhan.friends = [anika._id, maya._id, rafiul._id];
  farhan.following = [anika._id, maya._id, rafiul._id];
  farhan.followers = [anika._id, maya._id, rafiul._id];

  maya.friends = [anika._id, farhan._id, tariq._id, nadia._id];
  maya.following = [anika._id, farhan._id, tariq._id];
  maya.followers = [anika._id, farhan._id, tariq._id, nadia._id, rafiul._id];

  tariq.friends = [anika._id, maya._id];
  tariq.following = [anika._id, maya._id];
  tariq.followers = [anika._id, maya._id];

  nadia.friends = [maya._id];
  nadia.friendRequestsSent = [anika._id];
  nadia.following = [anika._id, maya._id];
  nadia.followers = [maya._id];

  rafiul.friends = [farhan._id];
  rafiul.following = [farhan._id, maya._id];
  rafiul.followers = [farhan._id];

  // Dynamic birthdays relative to today so the Birthdays card always has live data
  const localNow = new Date();
  const birthdayIn = (offsetDays, year) => {
    const d = new Date(localNow.getFullYear(), localNow.getMonth(), localNow.getDate() + offsetDays);
    return new Date(Date.UTC(year, d.getMonth(), d.getDate()));
  };
  maya.birthday = birthdayIn(0, 1994);
  tariq.birthday = birthdayIn(3, 1991);
  farhan.birthday = birthdayIn(12, 1996);
  anika.birthday = birthdayIn(45, 1997);

  await Promise.all(users.map((u) => u.save()));

  // Groups (Circles)
  const groups = await Group.insertMany([
    {
      name: 'Minimalist Design & Calm Tech',
      slug: 'minimalist-design-calm-tech',
      description: 'A circle for designers and engineers building uncluttered, humane software, architecture, and physical objects.',
      category: 'Design',
      privacy: 'public',
      coverPhoto: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80',
      creator: anika._id,
      admins: [anika._id],
      members: [anika._id, farhan._id, maya._id, nadia._id],
    },
    {
      name: 'MERN Builders Club',
      slug: 'mern-builders-club',
      description: 'MongoDB, Express, React, Node.js patterns, system architecture, performance tips, and weekend project demos.',
      category: 'Technology',
      privacy: 'public',
      coverPhoto: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80',
      creator: farhan._id,
      admins: [farhan._id],
      members: [farhan._id, anika._id, rafiul._id],
    },
    {
      name: 'Analog & Film Walkers',
      slug: 'analog-film-walkers',
      description: '35mm street photography, darkroom notes, photo walks, and quiet light studies from cities around the world.',
      category: 'Photography',
      privacy: 'public',
      coverPhoto: 'https://images.unsplash.com/photo-1452587925148-ce544e77e70d?auto=format&fit=crop&w=1200&q=80',
      creator: maya._id,
      admins: [maya._id],
      members: [maya._id, tariq._id, rafiul._id],
    },
  ]);

  // Posts (regular, photo, poll, group post, shared post)
  const now = Date.now();
  const post1 = await Post.create({
    author: maya._id,
    content:
      'Golden hour over the Pacific Northwest after three days of rain. There is something quietly grounding about walking without headphones and just noticing how light bends across wet cedar. #filmphotography #slowliving',
    media: [
      {
        url: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1200&q=80',
        type: 'image',
      },
    ],
    feeling: 'Peaceful',
    location: 'Olympic Peninsula, WA',
    privacy: 'public',
    reactions: [
      { user: anika._id, type: 'love' },
      { user: farhan._id, type: 'wow' },
      { user: tariq._id, type: 'like' },
    ],
    comments: [
      {
        author: anika._id,
        text: 'The mist rolling through those pines feels like a painting. Shot on 35mm?',
        likes: [maya._id],
        replies: [
          {
            author: maya._id,
            text: 'Portra 400 pushed one stop! Just got the scans back this morning.',
            likes: [anika._id, tariq._id],
          },
        ],
      },
    ],
    createdAt: new Date(now - 1000 * 60 * 42),
  });

  const post2 = await Post.create({
    author: farhan._id,
    content:
      'Weekend question for everyone building full-stack apps in 2026: what single choice improved your developer velocity the most this year? Curious what @anika.rahman thinks too. #mern #webdev',
    feeling: 'Curious',
    location: 'Dhaka',
    privacy: 'public',
    poll: {
      question: 'Biggest productivity unlock in your stack?',
      options: [
        { label: 'Tailwind CSS v4 CSS-first config', votes: [anika._id, farhan._id] },
        { label: 'Redux Toolkit & typed state slices', votes: [tariq._id] },
        { label: 'Real-time Socket.IO events out of the box', votes: [nadia._id] },
        { label: 'Strict minimal UI with fewer abstractions', votes: [maya._id, rafiul._id] },
      ],
    },
    reactions: [
      { user: anika._id, type: 'like' },
      { user: maya._id, type: 'care' },
      { user: nadia._id, type: 'like' },
    ],
    comments: [
      {
        author: tariq._id,
        text: 'Honestly a clean design system with light/dark native color-scheme support saves weeks of CSS fights.',
        likes: [farhan._id, anika._id],
      },
    ],
    createdAt: new Date(now - 1000 * 60 * 115),
  });

  const post3 = await Post.create({
    author: anika._id,
    content:
      'Rearranged my studio desk this morning — warm linen tones, one ceramic mug, natural north light, and zero visual clutter. Calm spaces produce calmer work. #minimalism #workspace',
    media: [
      {
        url: 'https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=1200&q=80',
        type: 'image',
      },
    ],
    feeling: 'Inspired',
    location: 'Dhanmondi, Dhaka',
    privacy: 'public',
    group: groups[0]._id,
    reactions: [
      { user: maya._id, type: 'love' },
      { user: farhan._id, type: 'like' },
      { user: tariq._id, type: 'love' },
      { user: nadia._id, type: 'wow' },
    ],
    comments: [
      {
        author: farhan._id,
        text: 'That desk lamp + natural wood combo is perfection.',
        likes: [anika._id],
      },
    ],
    createdAt: new Date(now - 1000 * 60 * 240),
  });

  await Post.create({
    author: tariq._id,
    content:
      'Freshly roasted Ethiopian Yirgacheffe hitting the tasting bar this Friday. Bright jasmine, bergamot, and a crisp peach finish. Drop by if you are around East London! #coffee #slowliving',
    media: [
      {
        url: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1200&q=80',
        type: 'image',
      },
    ],
    feeling: 'Celebrating',
    location: 'Shoreditch, London',
    privacy: 'public',
    reactions: [
      { user: anika._id, type: 'love' },
      { user: maya._id, type: 'haha' },
    ],
    createdAt: new Date(now - 1000 * 60 * 390),
  });

  // Save one post for Anika so Saved tab has initial content
  anika.savedPosts = [post1._id];
  await anika.save();

  // Stories (24h active)
  await Story.insertMany([
    {
      author: anika._id,
      caption: 'Morning pour-over & sketching new layouts for Alap.',
      mediaUrl: 'https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=800&q=80',
      viewers: [farhan._id, maya._id],
    },
    {
      author: farhan._id,
      caption: 'Shipping clean MERN code at 2 AM hits different when tests turn green.',
      background: 'linear-gradient(135deg, #0f172a 0%, #1d4ed8 55%, #38bdf8 100%)',
      viewers: [anika._id],
    },
    {
      author: maya._id,
      caption: 'Fresh 35mm contact sheets drying in the studio.',
      mediaUrl: 'https://images.unsplash.com/photo-1452587925148-ce544e77e70d?auto=format&fit=crop&w=800&q=80',
      viewers: [],
    },
    {
      author: tariq._id,
      caption: 'Friday cupping session starts at 4 PM — bringing vinyl records too.',
      background: 'linear-gradient(135deg, #292524 0%, #9a3412 60%, #f59e0b 100%)',
      viewers: [],
    },
  ]);

  // Marketplace listings
  await Listing.insertMany([
    {
      seller: farhan._id,
      title: 'Keychron Q1 Pro Wireless Mechanical Keyboard',
      description: 'CNC aluminum frame, tactile banana switches, PBT keycaps, original box and coiled USB-C cable included. Barely used.',
      price: 165,
      category: 'Electronics',
      condition: 'Like New',
      location: 'Banani, Dhaka',
      images: ['https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=900&q=80'],
    },
    {
      seller: maya._id,
      title: 'Olympus OM-1 35mm Film Camera + 50mm f/1.4',
      description: 'Clean viewfinder, light seals recently replaced, shutter speeds accurate across the dial. Ideal for street and travel photography.',
      price: 290,
      category: 'Electronics',
      condition: 'Good',
      location: 'Seattle, WA',
      images: ['https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=900&q=80'],
    },
    {
      seller: tariq._id,
      title: 'Minimalist Solid Oak Writing Desk',
      description: 'Hand-finished Scandinavian style desk with hidden cable tray. 140cm x 70cm. Pickup only.',
      price: 340,
      category: 'Furniture',
      condition: 'Like New',
      location: 'East London',
      images: ['https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=900&q=80'],
    },
    {
      seller: nadia._id,
      title: 'Design of Everyday Things + Grid Systems Bundle',
      description: 'Hardcover editions in pristine condition with no highlights or notes.',
      price: 45,
      category: 'Books',
      condition: 'New',
      location: 'Toronto, ON',
      images: ['https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80'],
    },
  ]);

  // Events relative to now (upcoming + one past)
  const at = (days, hour) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    d.setHours(hour, 0, 0, 0);
    return d;
  };
  await Event.insertMany([
    {
      title: 'Calm Tech Design Meetup',
      description:
        'An evening of short talks on building humane, uncluttered software. Bring a project to show and tell — tea and snacks provided.',
      category: 'Design',
      startsAt: at(2, 18),
      endsAt: at(2, 21),
      location: 'Studio Alap, Dhanmondi, Dhaka',
      coverPhoto: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80',
      host: anika._id,
      going: [anika._id, farhan._id, maya._id],
      interested: [nadia._id],
    },
    {
      title: 'MERN Builders Live Hack Night',
      description: 'Pair up, ship a feature in three hours, and demo it live. Socket.IO and Redux Toolkit experts on call.',
      category: 'Technology',
      startsAt: at(6, 20),
      endsAt: at(6, 23),
      isOnline: true,
      location: 'Online',
      coverPhoto: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1200&q=80',
      host: farhan._id,
      going: [farhan._id, rafiul._id],
      interested: [anika._id],
    },
    {
      title: 'Sunrise Film Photo Walk',
      description: 'A slow 35mm walk around the lake at golden hour. All cameras welcome — phones too.',
      category: 'Photography',
      startsAt: at(12, 6),
      endsAt: at(12, 9),
      location: 'Hatirjheel Lakefront, Dhaka',
      coverPhoto: 'https://images.unsplash.com/photo-1495121605193-b116b5b9c5fe?auto=format&fit=crop&w=1200&q=80',
      host: maya._id,
      going: [maya._id, tariq._id],
      interested: [],
    },
    {
      title: 'Sunday Supper Club: Vinyl & Pour-over',
      description: 'Jazz records, slow coffee, and good conversation.',
      category: 'Social',
      startsAt: at(-5, 19),
      endsAt: at(-5, 22),
      location: 'Kora Roasters, Shoreditch, London',
      coverPhoto: 'https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=1200&q=80',
      host: tariq._id,
      going: [tariq._id, anika._id, maya._id],
      interested: [],
    },
  ]);

  // Initial Conversation & Messages between Anika and Farhan
  const convo1 = await Conversation.create({
    participants: [anika._id, farhan._id],
  });
  const msg1 = await Message.create({
    conversation: convo1._id,
    sender: farhan._id,
    text: 'Hey Anika! Saw your studio desk post — the new minimalist layout looks super crisp.',
    readBy: [farhan._id, anika._id],
    createdAt: new Date(now - 1000 * 60 * 35),
  });
  const msg2 = await Message.create({
    conversation: convo1._id,
    sender: anika._id,
    text: 'Thank you Farhan! Are we still on for the design review over coffee later today?',
    readBy: [anika._id, farhan._id],
    createdAt: new Date(now - 1000 * 60 * 28),
  });
  const msg3 = await Message.create({
    conversation: convo1._id,
    sender: farhan._id,
    text: '100% — bringing my laptop with the live Socket.IO build ready to test.',
    readBy: [farhan._id],
    createdAt: new Date(now - 1000 * 60 * 12),
  });
  convo1.lastMessage = msg3._id;
  convo1.lastMessageAt = msg3.createdAt;
  await convo1.save();

  // Second Conversation with Maya
  const convo2 = await Conversation.create({
    participants: [anika._id, maya._id],
  });
  const msgMaya = await Message.create({
    conversation: convo2._id,
    sender: maya._id,
    text: 'Sending over the high-res cedar forest prints this weekend!',
    readBy: [maya._id],
    createdAt: new Date(now - 1000 * 60 * 65),
  });
  convo2.lastMessage = msgMaya._id;
  convo2.lastMessageAt = msgMaya.createdAt;
  await convo2.save();

  // Notifications for Anika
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
      actor: maya._id,
      type: 'comment_reply',
      post: post1._id,
      meta: 'Portra 400 pushed one stop!',
      read: false,
      createdAt: new Date(now - 1000 * 60 * 30),
    },
    {
      recipient: anika._id,
      actor: farhan._id,
      type: 'post_comment',
      post: post3._id,
      meta: 'That desk lamp + natural wood combo is perfection.',
      read: true,
      createdAt: new Date(now - 1000 * 60 * 180),
    },
    {
      recipient: anika._id,
      actor: tariq._id,
      type: 'post_reaction',
      post: post3._id,
      meta: 'love',
      read: true,
      createdAt: new Date(now - 1000 * 60 * 200),
    },
  ]);

  console.log('[Seed] Done! Demo login: anika@alap.social / Password123!');
  return true;
}
