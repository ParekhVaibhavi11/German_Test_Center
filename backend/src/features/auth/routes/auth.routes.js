import { Router } from 'express';
import {
  signup,
  signupSendOtp,
  signupComplete,
  verifyOtp,
  resendOtp,
  login,
  forgotPassword,
  resetPassword,
  getMe,
  updateMe,
  changePassword,
} from '../controllers/auth.controller.js';
import { requireAuth } from '../../../core/middleware/authMiddleware.js';
import { authLimiter } from '../../../core/middleware/rateLimiter.js';
import { validate } from '../../../core/middleware/validate.js';
import {
  signupSchema,
  completeSignupSchema,
  verifyOtpSchema,
  resendOtpSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  updateProfileSchema,
  changePasswordSchema,
} from '../validators/auth.schema.js';

const router = Router();

router.post('/signup', authLimiter, validate(signupSchema), signup);
router.post('/signup/send-otp', authLimiter, validate(signupSchema), signupSendOtp);
router.post('/signup/complete', authLimiter, validate(completeSignupSchema), signupComplete);
router.post('/verify-otp', authLimiter, validate(verifyOtpSchema), verifyOtp);
router.post('/resend-otp', authLimiter, validate(resendOtpSchema), resendOtp);
router.post('/login', authLimiter, validate(loginSchema), login);
router.post('/forgot-password', authLimiter, validate(forgotPasswordSchema), forgotPassword);
router.post('/reset-password', authLimiter, validate(resetPasswordSchema), resetPassword);
router.get('/me', requireAuth, getMe);
router.patch('/me', requireAuth, validate(updateProfileSchema), updateMe);
router.post('/change-password', requireAuth, validate(changePasswordSchema), changePassword);

export default router;
