import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  getUserProfile,
  loginUser,
  requestPasswordReset,
  resendUserOtp,
  resetUserPassword,
  signupUser,
  verifyUserOtp,
} from './auth.service.js';

export const signup = asyncHandler(async (req, res) => {
  const result = await signupUser(req.body);
  return res.status(201).json(result);
});

export const verifyOtp = asyncHandler(async (req, res) => {
  const result = await verifyUserOtp(req.body);
  return res.json(result);
});

export const resendOtp = asyncHandler(async (req, res) => {
  const result = await resendUserOtp(req.body);
  return res.json(result);
});

export const login = asyncHandler(async (req, res) => {
  const result = await loginUser(req.body);
  if (result.needsVerification) {
    return res.status(403).json({
      error: result.error,
      needsVerification: true,
      email: result.email,
    });
  }
  return res.json({ token: result.token, user: result.user });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const result = await requestPasswordReset(req.body);
  return res.json(result);
});

export const resetPassword = asyncHandler(async (req, res) => {
  const result = await resetUserPassword(req.body);
  return res.json(result);
});

export const getMe = asyncHandler(async (req, res) => {
  const result = await getUserProfile(req.user.id);
  return res.json(result);
});
