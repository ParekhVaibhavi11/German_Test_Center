import { mutate } from '../../../shared/api/client.js';

export function loginRequest({ identifier, password }) {
  return mutate('/auth/login', 'POST', { identifier, password });
}

export function sendSignupOtpRequest(payload) {
  return mutate('/auth/signup/send-otp', 'POST', payload);
}

export function completeSignupRequest({ signupToken, otp }) {
  return mutate('/auth/signup/complete', 'POST', { signupToken, otp });
}

export function verifyOtpRequest({ email, otp, purpose = 'email_verification' }) {
  return mutate('/auth/verify-otp', 'POST', { email, otp, purpose });
}

export function forgotPasswordRequest(email) {
  return mutate('/auth/forgot-password', 'POST', { email });
}

export function resetPasswordRequest({ email, otp, newPassword }) {
  return mutate('/auth/reset-password', 'POST', { email, otp, newPassword });
}

export function resendOtpRequest({ email, purpose }) {
  return mutate('/auth/resend-otp', 'POST', { email, purpose });
}
