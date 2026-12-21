import { apiClient } from '../../../lib/apiClient';

export const authApi = {
  getMe: () => apiClient.get('/auth/me'),
  login: (payload) => apiClient.post('/auth/login', payload),
  signup: (payload) => apiClient.post('/auth/signup', payload),
  verifyOtp: (payload) => apiClient.post('/auth/verify-otp', payload),
  resendOtp: (payload) => apiClient.post('/auth/resend-otp', payload),
  forgotPassword: (payload) => apiClient.post('/auth/forgot-password', payload),
  resetPassword: (payload) => apiClient.post('/auth/reset-password', payload),
};
