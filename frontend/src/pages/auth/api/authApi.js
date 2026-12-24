import { apiRequest } from '../../../shared/api/api.js';

export function loginRequest({ identifier, password }) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier, password }),
  });
}

export function sendSignupOtpRequest(payload) {
  return apiRequest('/auth/signup/send-otp', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function completeSignupRequest({ signupToken, otp }) {
  return apiRequest('/auth/signup/complete', {
    method: 'POST',
    body: JSON.stringify({ signupToken, otp }),
  });
}

export function verifyOtpRequest({ email, otp, purpose = 'email_verification' }) {
  return apiRequest('/auth/verify-otp', {
    method: 'POST',
    body: JSON.stringify({ email, otp, purpose }),
  });
}

export function forgotPasswordRequest(email) {
  return apiRequest('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export function resetPasswordRequest({ email, otp, newPassword }) {
  return apiRequest('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ email, otp, newPassword }),
  });
}

export function resendOtpRequest({ email, purpose }) {
  return apiRequest('/auth/resend-otp', {
    method: 'POST',
    body: JSON.stringify({ email, purpose }),
  });
}
