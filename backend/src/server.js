import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import morgan from 'morgan';
import { Server as SocketIOServer } from 'socket.io';
import { connectDB, disconnectDB } from './config/db.js';
import { compressJson } from './middleware/compress.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { uploadsDir } from './middleware/upload.js';
import authRoutes from './routes/authRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import eventRoutes from './routes/eventRoutes.js';
import groupRoutes from './routes/groupRoutes.js';
import marketplaceRoutes from './routes/marketplaceRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import postRoutes from './routes/postRoutes.js';
import searchRoutes from './routes/searchRoutes.js';
import storyRoutes from './routes/storyRoutes.js';
import userRoutes from './routes/userRoutes.js';
import { getOnlineCount, initSockets } from './sockets/index.js';
import { cached } from './utils/cache.js';
import Event from './models/Event.js';
import Group from './models/Group.js';
import Post from './models/Post.js';
import User from './models/User.js';
import { seedDatabaseIfEmpty } from './utils/seedData.js';

const app = express();
app.set('trust proxy', 1);
const server = http.createServer(app);

const staticAllowedOrigins = [
  process.env.CLIENT_URL || 'http://localhost:5173',
  process.env.RENDER_EXTERNAL_URL || '',
  process.env.SERVER_URL || '',
  'https://alap-eight.vercel.app',
  'https://alap-socialmeida.onrender.com',
]
  .join(',')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

function isOriginAllowed(origin, req) {
  if (!origin) return true;
  const cleanOrigin = origin.replace(/\/+$/, '');
  if (staticAllowedOrigins.includes('*') || staticAllowedOrigins.includes(cleanOrigin)) {
    return true;
  }
  if (req) {
    const host = (req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
    if (
      host &&
      (cleanOrigin === `https://${host}` || cleanOrigin === `http://${host}`)
    ) {
      return true;
    }
  }
  return false;
}

const corsDelegate = (req, callback) => {
  const origin = req.headers.origin;
  if (isOriginAllowed(origin, req)) {
    return callback(null, { origin: true, credentials: true });
  }
  return callback(new Error(`CORS blocked origin: ${origin}`));
};

const socketCorsOptions = {
  origin(origin, callback) {
    // Allow explicit origins + deployed Render/Vercel origins
    if (
      isOriginAllowed(origin) ||
      (origin && /\.(onrender\.com|vercel\.app)$/i.test(origin))
    ) {
      return callback(null, true);
    }
    return callback(new Error(`CORS blocked origin: ${origin}`));
  },
  credentials: true,
};

// Security headers via Helmet (configured for SPA, Google OAuth, Fonts, Sockets, and media)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", 'https://accounts.google.com'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com', 'https://accounts.google.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
        mediaSrc: ["'self'", 'blob:', 'https:'],
        connectSrc: ["'self'", 'https:', 'ws:', 'wss:'],
        frameSrc: ["'self'", 'https://accounts.google.com'],
      },
    },
  })
);
app.use(cors(corsDelegate));
app.use(compressJson());
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));
app.use(cookieParser());

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: Number(process.env.API_RATE_LIMIT_PER_MIN) || 300,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === '/health',
  message: { message: 'Too many requests. Please slow down briefly.' },
});
app.use('/api', apiLimiter);

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Static media uploads
app.use('/uploads', express.static(uploadsDir));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'alap-backend',
    timestamp: new Date().toISOString(),
  });
});

// Live public community stats (cached 20s to absorb high traffic bursts)
app.get('/api/stats', async (_req, res) => {
  const counts = await cached('stats:public', 20000, async () => {
    const [members, posts, circles, upcomingEvents] = await Promise.all([
      User.estimatedDocumentCount(),
      Post.countDocuments({ privacy: 'public' }),
      Group.estimatedDocumentCount(),
      Event.countDocuments({ startsAt: { $gte: new Date() } }),
    ]);
    return { members, posts, circles, upcomingEvents };
  });
  res.json({ ...counts, onlineNow: getOnlineCount() });
});

// Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/stories', storyRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/groups', groupRoutes);
app.use('/api/marketplace', marketplaceRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/events', eventRoutes);

// Serve built frontend SPA when deployed as a single full-stack service
const frontendDist = path.resolve(__dirname, '../../frontend/dist');
const frontendIndex = path.join(frontendDist, 'index.html');
if (fs.existsSync(frontendIndex)) {
  app.use(express.static(frontendDist));
  app.get('/{*splat}', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
      return next();
    }
    return res.sendFile(frontendIndex);
  });
}

// 404 & centralized error handler
app.use(notFoundHandler);
app.use(errorHandler);

// Real-time Socket.IO
const io = new SocketIOServer(server, {
  cors: socketCorsOptions,
});
initSockets(io);

const PORT = Number(process.env.PORT) || 5000;

async function start() {
  await connectDB();

  if (process.env.NODE_ENV !== 'production' && process.env.SEED_DEMO_DATA !== 'false') {
    await seedDatabaseIfEmpty();
  }

  server.listen(PORT, () => {
    console.log(`[Server] Alap API + Socket.IO running on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('[Server] Fatal startup error:', err);
  process.exit(1);
});

async function shutdown() {
  console.log('\n[Server] Shutting down gracefully...');
  server.close(async () => {
    await disconnectDB();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
