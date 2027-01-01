import { asyncHandler } from '../../../core/utils/asyncHandler.js';
import {
  changeUserPassword,
  completeSignupWithOtp,
  getUserProfile,
  loginUser,
  requestPasswordReset,
  requestSignupOtp,
  resendUserOtp,
  resetUserPassword,
  signupUser,
  updateUserProfile,
  verifyUserOtp,
} from '../services/auth.service.js';

export const signupSendOtp = asyncHandler(async (req, res) => {
  const result = await requestSignupOtp(req.body);
  return res.json(result);
});

export const signupComplete = asyncHandler(async (req, res) => {
  const result = await completeSignupWithOtp(req.body);
  return res.status(201).json(result);
});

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
      role: result.role,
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

export const updateMe = asyncHandler(async (req, res) => {
  const result = await updateUserProfile(req.user, req.body);
  return res.json(result);
});

export const changePassword = asyncHandler(async (req, res) => {
  const result = await changeUserPassword(req.user.id, req.body);
  return res.json(result);
});
