import React, { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { apiRequest, setAuthToken } from '../../services/api.js';
import { signupSchema } from '../../schemas/auth.schema.js';
import '../../styles/auth.css';

function maskEmail(email = '') {
  const [local, domain] = email.split('@');
  if (!local || !domain) return email;
  const visible = local.slice(0, 2);
  const end = local.length > 4 ? local.slice(-2) : '';
  return `${visible}***${end}@${domain}`;
}

export default function AuthPage({ onAuthSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'signup' | 'verify_otp' | 'forgot' | 'reset_otp'
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  // Login state
  const [identifier, setIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Signup state
  const [signupForm, setSignupForm] = useState({
    username: '',
    name: '',
    email: '',
    mobile: '',
    qualification: '',
    password: '',
  });

  // OTP & Reset state
  const [otpEmail, setOtpEmail] = useState('');
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [newPassword, setNewPassword] = useState('');
  const [signupToken, setSignupToken] = useState('');
  const [resendTimer, setResendTimer] = useState(0);
  const otpRefs = useRef([]);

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

  const handleOtpChange = (index, value) => {
    const clean = value.replace(/\D/g, '').slice(-1);
    const next = [...otpDigits];
    next[index] = clean;
    setOtpDigits(next);
    if (clean && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length === 6) {
      setOtpDigits(pasted.split(''));
      otpRefs.current[5]?.focus();
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier, password: loginPassword }),
      });
      setAuthToken(data.token);
      onAuthSuccess(data.user);
    } catch (err) {
      if (err.data?.needsVerification && err.data?.email) {
        setOtpEmail(err.data.email);
        setOtpDigits(['', '', '', '', '', '']);
        setResendTimer(60);
        setInfo('An OTP has been sent to your email.');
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
    setError('');
    setInfo('');
    const parsed = signupSchema.safeParse(signupForm);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Please check all required signup fields');
      return;
    }
    setLoading(true);
    try {
      const data = await apiRequest('/auth/signup/send-otp', {
        method: 'POST',
        body: JSON.stringify(parsed.data),
      });
      setSignupToken(data.signupToken || '');
      setOtpEmail(data.email || parsed.data.email);
      setOtpDigits(['', '', '', '', '', '']);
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

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    const otp = otpDigits.join('');
    if (otp.length !== 6) {
      setError('Please enter the 6-digit OTP.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const data = signupToken
        ? await apiRequest('/auth/signup/complete', {
            method: 'POST',
            body: JSON.stringify({ signupToken, otp }),
          })
        : await apiRequest('/auth/verify-otp', {
            method: 'POST',
            body: JSON.stringify({ email: otpEmail, otp, purpose: 'email_verification' }),
          });
      setSignupToken('');
      setAuthToken(data.token);
      onAuthSuccess(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotRequest = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      await apiRequest('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: otpEmail }),
      });
      setOtpDigits(['', '', '', '', '', '']);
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
    const otp = otpDigits.join('');
    if (otp.length !== 6) {
      setError('Please enter the 6-digit OTP.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const data = await apiRequest('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email: otpEmail, otp, newPassword }),
      });
      setInfo(data.message);
      setMode('login');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async (purpose) => {
    if (resendTimer > 0) return;
    setError('');
    try {
      let data = null;
      if (signupToken && purpose === 'email_verification') {
        data = await apiRequest('/auth/signup/send-otp', {
          method: 'POST',
          body: JSON.stringify(signupForm),
        });
        setSignupToken(data.signupToken || '');
      } else {
        data = await apiRequest('/auth/resend-otp', {
          method: 'POST',
          body: JSON.stringify({ email: otpEmail, purpose }),
        });
      }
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

  return (
    <div className="auth-split-shell">
      <div className="auth-visual-panel">
        <img
          src="/auth-hero.jpg"
          alt="Bright Future Foundation German CBT"
          className="auth-hero-img"
        />
      </div>

      <div className="auth-form-panel">
        <div className="auth-card">
          <div className="auth-brand">
            <span className="auth-brand-bff">BFF</span>
            <span className="auth-brand-divider" />
            <span className="auth-brand-text">
              Bright
              <br />
              Future
              <br />
              Foundation
            </span>
          </div>

          {(mode === 'login' || mode === 'signup') && (
            <>
              <h1 className="auth-title">
                {mode === 'login' ? 'Welcome Back' : 'Create Account'}
              </h1>
              <p className="auth-subtitle">
                {mode === 'login'
                  ? 'Enter your credentials to access your German CBT dashboard.'
                  : 'Sign up to start practicing German CBT mock tests.'}
              </p>

              <div className="auth-tabs">
                <button
                  type="button"
                  className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
                  onClick={() => {
                    setMode('login');
                    setSignupToken('');
                    setError('');
                    setInfo('');
                  }}
                >
                  Log In
                </button>
                <button
                  type="button"
                  className={`auth-tab ${mode === 'signup' ? 'active' : ''}`}
                  onClick={() => {
                    setMode('signup');
                    setSignupToken('');
                    setError('');
                    setInfo('');
                  }}
                >
                  Sign Up
                </button>
              </div>
            </>
          )}

          {error && <div className="auth-alert error">{error}</div>}
          {info && <div className="auth-alert success">{info}</div>}

          {mode === 'login' && (
            <form onSubmit={handleLogin}>
              <div className="auth-field">
                <label>Email or Username</label>
                <input
                  className="auth-input"
                  type="text"
                  placeholder="student@example.com"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                />
              </div>

              <div className="auth-field">
                <label>Password</label>
                <div className="auth-input-wrap">
                  <input
                    className="auth-input"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="auth-eye-btn"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="auth-forgot-row">
                <button
                  type="button"
                  className="auth-link-btn"
                  onClick={() => {
                    setError('');
                    setInfo('');
                    setMode('forgot');
                  }}
                >
                  Forgot Password?
                </button>
              </div>

              <button type="submit" className="auth-submit-btn" disabled={loading}>
                {loading ? 'Logging in...' : 'Log In'}
              </button>
            </form>
          )}

          {mode === 'signup' && (
            <form onSubmit={handleSignup}>
              <div className="auth-grid-2">
                <div className="auth-field">
                  <label>Username *</label>
                  <input
                    className="auth-input"
                    type="text"
                    placeholder="Unique username"
                    value={signupForm.username}
                    onChange={(e) => setSignupForm({ ...signupForm, username: e.target.value })}
                    required
                  />
                </div>
                <div className="auth-field">
                  <label>Full Name *</label>
                  <input
                    className="auth-input"
                    type="text"
                    placeholder="Your full name"
                    value={signupForm.name}
                    onChange={(e) => setSignupForm({ ...signupForm, name: e.target.value })}
                    required
                  />
                </div>
                <div className="auth-field">
                  <label>Email Address *</label>
                  <input
                    className="auth-input"
                    type="email"
                    placeholder="name@example.com"
                    value={signupForm.email}
                    onChange={(e) => setSignupForm({ ...signupForm, email: e.target.value })}
                    required
                  />
                </div>
                <div className="auth-field">
                  <label>Mobile Number (10 digits) *</label>
                  <input
                    className="auth-input"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    pattern="\d{10}"
                    placeholder="e.g. 9876543210"
                    value={signupForm.mobile}
                    onChange={(e) =>
                      setSignupForm({
                        ...signupForm,
                        mobile: e.target.value.replace(/\D/g, '').slice(0, 10),
                      })
                    }
                    required
                  />
                </div>
                <div className="auth-field">
                  <label>Class / Qualification</label>
                  <input
                    className="auth-input"
                    type="text"
                    placeholder="e.g. 12th, Graduate"
                    value={signupForm.qualification}
                    onChange={(e) => setSignupForm({ ...signupForm, qualification: e.target.value })}
                  />
                </div>
                <div className="auth-field">
                  <label>Password *</label>
                  <div className="auth-input-wrap">
                    <input
                      className="auth-input"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="••••••••"
                      value={signupForm.password}
                      onChange={(e) => setSignupForm({ ...signupForm, password: e.target.value })}
                      required
                    />
                    <button
                      type="button"
                      className="auth-eye-btn"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: 4 }}>
                    Min 8 chars, 1 uppercase, 1 lowercase, 1 number
                  </div>
                </div>
              </div>

              <button type="submit" className="auth-submit-btn" disabled={loading}>
                {loading ? 'Sending OTP...' : 'Sign Up'}
              </button>
            </form>
          )}

          {(mode === 'verify_otp' || mode === 'reset_otp') && (
            <form onSubmit={mode === 'verify_otp' ? handleVerifyOtp : handleResetPassword}>
              <div className="auth-otp-shield">
                <ShieldCheck size={22} />
              </div>
              <h1 className="auth-title">
                {mode === 'verify_otp' ? 'Email Verification' : 'Reset Password'}
              </h1>
              <p className="auth-subtitle">
                We&apos;ve sent a 6-digit OTP to {maskEmail(otpEmail)}
              </p>

              <div className="auth-field">
                <label>6-Digit OTP</label>
                <div className="auth-otp-boxes" onPaste={handleOtpPaste}>
                  {otpDigits.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        otpRefs.current[idx] = el;
                      }}
                      className="auth-otp-box"
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpChange(idx, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                    />
                  ))}
                </div>
              </div>

              {mode === 'reset_otp' && (
                <div className="auth-field">
                  <label>New Password</label>
                  <input
                    className="auth-input"
                    type="password"
                    placeholder="Enter new password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />
                </div>
              )}

              <button type="submit" className="auth-submit-btn" disabled={loading}>
                {loading
                  ? 'Verifying...'
                  : mode === 'verify_otp'
                  ? 'Verify & Continue'
                  : 'Reset Password'}
              </button>

              <div className="auth-otp-footer">
                <button
                  type="button"
                  className="auth-link-btn"
                  disabled={resendTimer > 0}
                  onClick={() =>
                    handleResend(mode === 'verify_otp' ? 'email_verification' : 'password_reset')
                  }
                >
                  {resendTimer > 0 ? `Resend Code (${resendTimer}s)` : 'Resend Code'}
                </button>
                <button
                  type="button"
                  className="auth-link-btn"
                  onClick={() => {
                    setMode('login');
                    setError('');
                    setInfo('');
                  }}
                >
                  Back to Login
                </button>
              </div>
            </form>
          )}

          {mode === 'forgot' && (
            <form onSubmit={handleForgotRequest}>
              <h1 className="auth-title">Forgot Password</h1>
              <p className="auth-subtitle">
                Enter your registered email to receive a 6-digit reset OTP.
              </p>
              <div className="auth-field">
                <label>Email Address</label>
                <input
                  className="auth-input"
                  type="email"
                  placeholder="student@example.com"
                  value={otpEmail}
                  onChange={(e) => setOtpEmail(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="auth-submit-btn" disabled={loading}>
                {loading ? 'Sending OTP...' : 'Send 6-Digit OTP'}
              </button>
              <div className="auth-otp-footer">
                <button
                  type="button"
                  className="auth-link-btn"
                  onClick={() => {
                    setMode('login');
                    setError('');
                    setInfo('');
                  }}
                >
                  Back to Login
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
