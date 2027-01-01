import { useEffect, useState } from 'react';
import { setAuthToken } from '../../../shared/api/client.js';
import { signupSchema } from '../schemas/auth.schema.js';
import {
  completeSignupRequest,
  forgotPasswordRequest,
  loginRequest,
  resendOtpRequest,
  resetPasswordRequest,
  sendSignupOtpRequest,
  verifyOtpRequest,
} from '../api/authApi.js';

export function useAuthFlow(onAuthSuccess) {
  const [mode, setMode] = useState('login'); // 'login' | 'signup' | 'verify_otp' | 'forgot' | 'reset_otp'
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const [identifier, setIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [signupForm, setSignupForm] = useState({
    username: '',
    name: '',
    email: '',
    mobile: '',
    qualification: '',
    password: '',
  });

  const [otpEmail, setOtpEmail] = useState('');
  const [otpRole, setOtpRole] = useState(null);
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [signupToken, setSignupToken] = useState('');
  const [resendTimer, setResendTimer] = useState(0);
  const [celebration, setCelebration] = useState({ show: false, message: '' });
  const [isDark, setIsDark] = useState(
    () => document.documentElement.getAttribute('data-theme') === 'dark'
  );

  useEffect(() => {
    if (resendTimer <= 0) return undefined;
    const t = setTimeout(() => setResendTimer((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendTimer]);

  useEffect(() => {
    if (!info) return undefined;
    const t = setTimeout(() => setInfo(''), 4000);
    return () => clearTimeout(t);
  }, [info]);

  const toggleTheme = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);
    if (nextDark) {
      document.documentElement.setAttribute('data-theme', 'dark');
      try {
        localStorage.setItem('bff_theme', 'dark');
      } catch {
        // ignore storage errors
      }
    } else {
      document.documentElement.removeAttribute('data-theme');
      try {
        localStorage.setItem('bff_theme', 'light');
      } catch {
        // ignore storage errors
      }
    }
  };

  const resetMessages = () => {
    setError('');
    setInfo('');
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    if (nextMode === 'login' || nextMode === 'signup' || nextMode === 'forgot') {
      setSignupToken('');
      setOtpRole(null);
    }
    resetMessages();
  };

  // No 2FA / success animation for students — students proceed directly.
  const completeAuth = (token, user, message = 'Verified Successfully!') => {
    setAuthToken(token);
    if (user?.role === 'student') {
      onAuthSuccess(user);
      return;
    }
    setCelebration({ show: true, message });
    setTimeout(() => {
      setCelebration({ show: false, message: '' });
      onAuthSuccess(user);
    }, 1350);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      const data = await loginRequest({ identifier, password: loginPassword });
      completeAuth(data.token, data.user, 'Login Successful!');
    } catch (err) {
      if (err.data?.needsVerification && err.data?.email) {
        const role = err.data.role || null;
        setOtpEmail(err.data.email);
        setOtpRole(role);
        setOtp('');
        setResendTimer(60);
        setInfo(
          role === 'admin'
            ? 'An OTP has been sent to your admin email.'
            : role === 'teacher'
              ? 'An OTP has been sent to your staff email.'
              : 'An OTP has been sent to your email.'
        );
        setMode('verify_otp');
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    resetMessages();
    const parsed = signupSchema.safeParse(signupForm);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Please check all required signup fields');
      return;
    }
    setLoading(true);
    try {
      const data = await sendSignupOtpRequest(parsed.data);
      setSignupToken(data.signupToken || '');
      setOtpEmail(data.email || parsed.data.email);
      setOtpRole('student');
      setOtp('');
      setResendTimer(60);
      setInfo(
        data.devOtp
          ? `SMTP email delivery failed/unavailable in dev. Use OTP: ${data.devOtp}`
          : 'A 6-digit OTP has been sent to your email. Verify it to create your account.'
      );
      setMode('verify_otp');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e, overrideOtp = null) => {
    if (e) e.preventDefault();
    if (loading) return;
    const code = overrideOtp ?? otp;
    if (code.length !== 6) {
      setError('Please enter the 6-digit OTP.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const data = signupToken
        ? await completeSignupRequest({ signupToken, otp: code })
        : await verifyOtpRequest({ email: otpEmail, otp: code, purpose: 'email_verification' });
      setSignupToken('');
      completeAuth(data.token, data.user, 'Verified Successfully!');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotRequest = async (e) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      await forgotPasswordRequest(otpEmail);
      setOtp('');
      setResendTimer(60);
      setInfo('A 6-digit reset OTP has been sent to your email.');
      setMode('reset_otp');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (otp.length !== 6) {
      setError('Please enter the 6-digit OTP.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const data = await resetPasswordRequest({ email: otpEmail, otp, newPassword });
      setInfo(data.message);
      setOtp('');
      setMode('login');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async (purpose) => {
    if (resendTimer > 0 || loading) return;
    setResendTimer(60);
    setError('');
    try {
      const data =
        signupToken && purpose === 'email_verification'
          ? await sendSignupOtpRequest(signupForm)
          : await resendOtpRequest({ email: otpEmail, purpose });
      if (data?.signupToken) setSignupToken(data.signupToken);
      setResendTimer(60);
      setInfo(
        data?.devOtp
          ? `SMTP email delivery failed/unavailable in dev. Use OTP: ${data.devOtp}`
          : 'A new 6-digit OTP has been sent.'
      );
    } catch (err) {
      setError(err.message);
    }
  };

  return {
    mode,
    showPassword,
    setShowPassword,
    loading,
    error,
    info,
    identifier,
    setIdentifier,
    loginPassword,
    setLoginPassword,
    signupForm,
    setSignupForm,
    otpEmail,
    otpRole,
    setOtpEmail,
    otp,
    setOtp,
    newPassword,
    setNewPassword,
    resendTimer,
    celebration,
    isDark,
    toggleTheme,
    switchMode,
    handleLogin,
    handleSignup,
    handleVerifyOtp,
    handleForgotRequest,
    handleResetPassword,
    handleResend,
  };
}
