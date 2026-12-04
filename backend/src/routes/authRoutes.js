import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  checkUsername,
  demoLogin,
  forgotPassword,
  getGoogleConfig,
  getMe,
  googleIdTokenLogin,
  googleOAuthCallback,
  googleOAuthStart,
  login,
  logout,
  refresh,
  register,
  resendVerification,
  resetPassword,
  verifyEmail,
} from '../controllers/authController.js';
import { optionalAuth, protect } from '../middleware/auth.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many auth requests, please try again shortly.' },
});

router.get('/google/config', getGoogleConfig);
router.get('/google/start', googleOAuthStart);
router.get('/google/callback', googleOAuthCallback);
router.post('/google', authLimiter, googleIdTokenLogin);

router.get('/check-username', checkUsername);
router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.post('/demo', demoLogin);
router.post('/refresh', refresh);
router.post('/logout', logout);
router.get('/me', protect, getMe);

router.post('/verify-email', optionalAuth, verifyEmail);
router.post('/resend-verification', protect, authLimiter, resendVerification);
router.post('/forgot-password', authLimiter, forgotPassword);
router.post('/reset-password', authLimiter, resetPassword);

export default router;
