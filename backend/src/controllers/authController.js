import crypto from 'crypto';
import { OAuth2Client } from 'google-auth-library';
import jwt from 'jsonwebtoken';
import {
  sendPasswordResetEmail,
  sendVerificationEmail,
  sendWelcomeEmail,
} from '../config/mail.js';
import {
  clearRefreshCookie,
  getRefreshSecret,
  setRefreshCookie,
  signAccessToken,
  signRefreshToken,
} from '../middleware/auth.js';
import User from '../models/User.js';
import { seedDatabaseIfEmpty } from '../utils/seedData.js';

function sha256(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}

async function generateUniqueUsername(baseName, email) {
  const seed = (baseName || email.split('@')[0] || 'user')
    .normalize('NFKD')
    .replace(/[^\p{L}\p{N}]+/gu, '.')
    .replace(/^\.+|\.+$/g, '')
    .toLowerCase()
    .slice(0, 24) || 'member';

  let candidate = seed;
  let counter = 0;
  while (await User.exists({ username: candidate })) {
    counter += 1;
    candidate = `${seed}${counter}${crypto.randomInt(10, 99)}`;
  }
  return candidate;
}

function getGoogleClient() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const callbackUrl =
    process.env.GOOGLE_CALLBACK_URL ||
    `${process.env.SERVER_URL || 'http://localhost:5000'}/api/auth/google/callback`;

  return new OAuth2Client(clientId, clientSecret, callbackUrl);
}

async function issueAuthSession(user, res) {
  const accessToken = signAccessToken(user._id);
  const refreshToken = signRefreshToken(user._id);

  user.refreshTokenHash = sha256(refreshToken);
  user.lastActiveAt = new Date();
  await user.save({ validateBeforeSave: false });

  setRefreshCookie(res, refreshToken);
  return {
    accessToken,
    user: user.toSafeProfile(),
  };
}

export async function getGoogleConfig(_req, res) {
  const clientId = process.env.GOOGLE_CLIENT_ID || '';
  res.json({
    enabled: Boolean(clientId),
    clientId,
    oauthRedirectEnabled: Boolean(clientId && process.env.GOOGLE_CLIENT_SECRET),
  });
}

export async function checkUsername(req, res) {
  const raw = String(req.query.username || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '');

  if (raw.length < 3) {
    return res.json({ available: false, reason: 'At least 3 characters required' });
  }

  const taken = await User.exists({ username: raw });
  res.json({ available: !taken, username: raw });
}

export async function register(req, res) {
  const { name, email, password, username: requestedUsername, birthday, gender } = req.body;

  if (!name?.trim() || !email?.trim() || !password) {
    return res.status(400).json({ message: 'Full name, email, and password are required' });
  }

  if (password.length < 8) {
    return res.status(400).json({ message: 'Password must be at least 8 characters' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    return res.status(409).json({ message: 'An account with this email already exists' });
  }

  let parsedBirthday = null;
  if (birthday) {
    const dt = new Date(birthday);
    if (Number.isNaN(dt.getTime())) {
      return res.status(400).json({ message: 'Please provide a valid date of birth' });
    }
    const minAgeCutoff = new Date();
    minAgeCutoff.setFullYear(minAgeCutoff.getFullYear() - 13);
    if (dt > minAgeCutoff) {
      return res.status(400).json({ message: 'You must be at least 13 years old to join Alap' });
    }
    parsedBirthday = dt;
  }

  let username;
  if (requestedUsername?.trim()) {
    const clean = requestedUsername
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9._-]/g, '');
    if (clean.length < 3) {
      return res.status(400).json({ message: 'Username must be at least 3 valid characters' });
    }
    if (await User.exists({ username: clean })) {
      return res.status(409).json({ message: 'That username is already taken' });
    }
    username = clean;
  } else {
    username = await generateUniqueUsername(name.trim(), normalizedEmail);
  }

  const validGenders = ['', 'Female', 'Male', 'Non-binary', 'Prefer not to say'];
  const cleanGender = validGenders.includes(gender) ? gender : '';

  const otp = String(crypto.randomInt(100000, 999999));
  const rawToken = crypto.randomBytes(32).toString('hex');

  const user = await User.create({
    name: name.trim(),
    username,
    email: normalizedEmail,
    password,
    birthday: parsedBirthday,
    gender: cleanGender,
    authProvider: 'local',
    isVerified: false,
    emailVerifyOtpHash: sha256(otp),
    emailVerifyTokenHash: sha256(rawToken),
    emailVerifyExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });

  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  const verifyUrl = `${clientUrl}/verify-email?token=${rawToken}`;

  let mailResult = { previewUrl: null };
  try {
    mailResult = await sendVerificationEmail({
      to: user.email,
      name: user.name,
      otp,
      verifyUrl,
    });
  } catch (err) {
    console.warn('[Mail] Could not send verification email:', err.message);
  }

  const session = await issueAuthSession(user, res);
  res.status(201).json({
    ...session,
    message: 'Account created! Check your email for your 6-digit verification code.',
    mailPreviewUrl: mailResult.previewUrl || undefined,
    ...(process.env.NODE_ENV !== 'production' ? { devOtp: otp } : {}),
  });
}

export async function login(req, res) {
  const { identifier, email, password } = req.body;
  const loginValue = (identifier || email || '').trim().toLowerCase();

  if (!loginValue || !password) {
    return res.status(400).json({ message: 'Email/username and password are required' });
  }

  const user = await User.findOne({
    $or: [{ email: loginValue }, { username: loginValue }],
  }).select('+password');

  if (!user) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  if (!user.password && user.authProvider === 'google') {
    return res.status(400).json({
      message: 'This account uses Google Sign-In. Please continue with Google.',
    });
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  const session = await issueAuthSession(user, res);
  res.json(session);
}

export async function demoLogin(req, res) {
  if (process.env.NODE_ENV === 'production' && process.env.ENABLE_DEMO_LOGIN !== 'true') {
    return res.status(403).json({ message: 'Demo login is disabled in production' });
  }

  if (process.env.SEED_DEMO_DATA !== 'false') {
    await seedDatabaseIfEmpty();
  }
  const targetEmail = (req.body?.email || 'anika@alap.social').toLowerCase();
  const user = await User.findOne({ email: targetEmail });
  if (!user) {
    return res.status(404).json({ message: 'Demo account not found' });
  }

  const session = await issueAuthSession(user, res);
  res.json(session);
}

export async function refresh(req, res) {
  const token = req.cookies?.alap_refresh_token;
  if (!token) {
    return res.status(401).json({ message: 'No refresh token' });
  }

  try {
    const decoded = jwt.verify(token, getRefreshSecret());
    const user = await User.findById(decoded.sub).select('+refreshTokenHash');
    if (!user || !user.refreshTokenHash || user.refreshTokenHash !== sha256(token)) {
      clearRefreshCookie(res);
      return res.status(401).json({ message: 'Refresh session expired or revoked' });
    }

    const session = await issueAuthSession(user, res);
    res.json(session);
  } catch {
    clearRefreshCookie(res);
    return res.status(401).json({ message: 'Invalid refresh token' });
  }
}

export async function logout(req, res) {
  try {
    const token = req.cookies?.alap_refresh_token;
    if (token) {
      const decoded = jwt.verify(token, getRefreshSecret());
      await User.findByIdAndUpdate(decoded.sub, { $unset: { refreshTokenHash: 1 } });
    }
  } catch {
    // Clear cookie regardless
  }
  clearRefreshCookie(res);
  res.json({ message: 'Signed out successfully' });
}

export async function getMe(req, res) {
  res.json({ user: req.user.toSafeProfile() });
}

export async function verifyEmail(req, res) {
  const { token, otp, email } = req.body;

  let user = null;
  if (token) {
    user = await User.findOne({
      emailVerifyTokenHash: sha256(token),
      emailVerifyExpires: { $gt: new Date() },
    }).select('+emailVerifyTokenHash +emailVerifyOtpHash +emailVerifyExpires');
  } else if (otp) {
    const query = {
      emailVerifyOtpHash: sha256(String(otp).trim()),
      emailVerifyExpires: { $gt: new Date() },
    };
    if (req.user) {
      query._id = req.user._id;
    } else if (email) {
      query.email = email.trim().toLowerCase();
    } else {
      return res.status(400).json({ message: 'Email is required alongside verification code' });
    }
    user = await User.findOne(query).select(
      '+emailVerifyTokenHash +emailVerifyOtpHash +emailVerifyExpires'
    );
  } else {
    return res.status(400).json({ message: 'Provide a verification token or 6-digit code' });
  }

  if (!user) {
    return res.status(400).json({ message: 'Invalid or expired verification code/link' });
  }

  user.isVerified = true;
  user.emailVerifyTokenHash = undefined;
  user.emailVerifyOtpHash = undefined;
  user.emailVerifyExpires = undefined;
  await user.save({ validateBeforeSave: false });

  try {
    await sendWelcomeEmail({ to: user.email, name: user.name });
  } catch {
    // non-fatal
  }

  res.json({
    message: 'Email verified successfully',
    user: user.toSafeProfile(),
  });
}

export async function resendVerification(req, res) {
  const user = req.user;
  if (user.isVerified) {
    return res.json({ message: 'Your email is already verified' });
  }

  const otp = String(crypto.randomInt(100000, 999999));
  const rawToken = crypto.randomBytes(32).toString('hex');

  user.emailVerifyOtpHash = sha256(otp);
  user.emailVerifyTokenHash = sha256(rawToken);
  user.emailVerifyExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  const verifyUrl = `${clientUrl}/verify-email?token=${rawToken}`;

  const mailResult = await sendVerificationEmail({
    to: user.email,
    name: user.name,
    otp,
    verifyUrl,
  });

  res.json({
    message: 'Verification email sent',
    mailPreviewUrl: mailResult.previewUrl || undefined,
    ...(process.env.NODE_ENV !== 'production' ? { devOtp: otp } : {}),
  });
}

export async function forgotPassword(req, res) {
  const { email } = req.body;
  if (!email?.trim()) {
    return res.status(400).json({ message: 'Email address is required' });
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() });
  if (!user) {
    // Do not leak account existence
    return res.json({
      message: 'If an account matches that email, a password reset link has been sent.',
    });
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  user.resetPasswordTokenHash = sha256(rawToken);
  user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  const resetUrl = `${clientUrl}/reset-password?token=${rawToken}`;

  const mailResult = await sendPasswordResetEmail({
    to: user.email,
    name: user.name,
    resetUrl,
  });

  res.json({
    message: 'If an account matches that email, a password reset link has been sent.',
    mailPreviewUrl: mailResult.previewUrl || undefined,
    ...(process.env.NODE_ENV !== 'production' ? { devResetToken: rawToken } : {}),
  });
}

export async function resetPassword(req, res) {
  const { token, password } = req.body;
  if (!token || !password || password.length < 6) {
    return res.status(400).json({
      message: 'Valid reset token and a new password (min 6 characters) are required',
    });
  }

  const user = await User.findOne({
    resetPasswordTokenHash: sha256(token),
    resetPasswordExpires: { $gt: new Date() },
  }).select('+resetPasswordTokenHash +resetPasswordExpires +refreshTokenHash');

  if (!user) {
    return res.status(400).json({ message: 'Reset link is invalid or has expired' });
  }

  user.password = password;
  user.resetPasswordTokenHash = undefined;
  user.resetPasswordExpires = undefined;
  user.refreshTokenHash = undefined;
  await user.save();

  res.json({ message: 'Password updated successfully. You can now sign in.' });
}

async function upsertGoogleUser({ sub, email, name, picture }) {
  const normalizedEmail = email.toLowerCase();
  let user = await User.findOne({ $or: [{ googleId: sub }, { email: normalizedEmail }] });

  if (!user) {
    const username = await generateUniqueUsername(name, normalizedEmail);
    user = await User.create({
      name: name || normalizedEmail.split('@')[0],
      username,
      email: normalizedEmail,
      googleId: sub,
      authProvider: 'google',
      avatar: picture || '',
      isVerified: true,
    });
  } else {
    let changed = false;
    if (!user.googleId) {
      user.googleId = sub;
      changed = true;
    }
    if (!user.isVerified) {
      user.isVerified = true;
      changed = true;
    }
    if (!user.avatar && picture) {
      user.avatar = picture;
      changed = true;
    }
    if (changed) await user.save({ validateBeforeSave: false });
  }

  return user;
}

export async function googleIdTokenLogin(req, res) {
  const { credential } = req.body;
  const clientId = process.env.GOOGLE_CLIENT_ID;

  if (!clientId) {
    return res.status(503).json({
      message:
        'Google OAuth is not configured yet. Add GOOGLE_CLIENT_ID in backend/.env and VITE_GOOGLE_CLIENT_ID in frontend/.env.',
    });
  }

  if (!credential) {
    return res.status(400).json({ message: 'Google ID token credential is required' });
  }

  const client = getGoogleClient();
  const ticket = await client.verifyIdToken({
    idToken: credential,
    audience: clientId,
  });

  const payload = ticket.getPayload();
  if (!payload?.email || !payload?.sub) {
    return res.status(401).json({ message: 'Unable to verify Google account payload' });
  }

  const user = await upsertGoogleUser(payload);
  const session = await issueAuthSession(user, res);
  res.json(session);
}

export async function googleOAuthStart(_req, res) {
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    return res.status(503).json({
      message: 'Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in backend/.env to use OAuth redirect.',
    });
  }

  const client = getGoogleClient();
  const url = client.generateAuthUrl({
    access_type: 'offline',
    scope: ['openid', 'email', 'profile'],
    prompt: 'select_account',
  });

  res.redirect(url);
}

export async function googleOAuthCallback(req, res) {
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  const { code, error } = req.query;

  if (error || !code) {
    return res.redirect(`${clientUrl}/login?oauthError=${encodeURIComponent(error || 'cancelled')}`);
  }

  try {
    const client = getGoogleClient();
    const { tokens } = await client.getToken(String(code));
    if (!tokens.id_token) {
      throw new Error('Missing ID token from Google');
    }

    const ticket = await client.verifyIdToken({
      idToken: tokens.id_token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    const user = await upsertGoogleUser(payload);
    await issueAuthSession(user, res);

    // Refresh cookie is now set; frontend callback calls /api/auth/refresh to hydrate access token
    return res.redirect(`${clientUrl}/auth/google/callback`);
  } catch (err) {
    console.error('[Google OAuth Callback Error]', err.message);
    return res.redirect(`${clientUrl}/login?oauthError=google_auth_failed`);
  }
}
