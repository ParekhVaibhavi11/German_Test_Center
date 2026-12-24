import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useAuthFlow } from './hooks/useAuthFlow.js';
import LoginForm from './components/LoginForm.jsx';
import SignupForm from './components/SignupForm.jsx';
import VerifyOTPForm from './components/VerifyOTPForm.jsx';
import ForgotPasswordForm from './components/ForgotPasswordForm.jsx';
import ResetPasswordForm from './components/ResetPasswordForm.jsx';
import BffSuccessAnimation from './components/BffSuccessAnimation.jsx';
import './AuthPage.css';

function maskEmail(email = '') {
  const [local, domain] = email.split('@');
  if (!local || !domain) return email;
  const visible = local.slice(0, 2);
  const end = local.length > 4 ? local.slice(-2) : '';
  return `${visible}***${end}@${domain}`;
}

export default function AuthPage({ onAuthSuccess }) {
  const auth = useAuthFlow(onAuthSuccess);
  const { mode, error, info, otpEmail, celebration, isDark, toggleTheme, switchMode } = auth;

  return (
    <div className="auth-split-shell">
      <div className="auth-visual-panel">
        <img
          src="/auth-hero.jpg"
          alt="Bright Future Foundation German CBT"
          className="auth-hero-img"
        />
        <div className="auth-image-overlay" />
      </div>

      <div className="auth-form-panel">
        <button
          type="button"
          className="auth-theme-toggle"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        <div className="auth-card auth-step-animate" key={mode}>
          <img
            className="auth-brand-logo"
            src="/assets/bright-future-foundation-login.png"
            alt="Bright Future Foundation"
            width="3530"
            height="974"
          />

          {(mode === 'login' || mode === 'signup') && (
            <>
              <h1 className="auth-title">
                {mode === 'login' ? 'Welcome Back' : 'Create Account'}
              </h1>
              <p className="auth-subtitle">
                {mode === 'login'
                  ? 'Enter your credentials to access your German CBT portal.'
                  : 'Sign up to start practicing German CBT mock tests.'}
              </p>

              <div className="auth-tabs">
                <button
                  type="button"
                  className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
                  onClick={() => switchMode('login')}
                >
                  Log In
                </button>
                <button
                  type="button"
                  className={`auth-tab ${mode === 'signup' ? 'active' : ''}`}
                  onClick={() => switchMode('signup')}
                >
                  Sign Up
                </button>
              </div>
            </>
          )}

          {error && <div className="auth-alert error">{error}</div>}
          {info && <div className="auth-alert success">{info}</div>}

          {mode === 'login' && (
            <LoginForm
              identifier={auth.identifier}
              setIdentifier={auth.setIdentifier}
              password={auth.loginPassword}
              setPassword={auth.setLoginPassword}
              showPassword={auth.showPassword}
              setShowPassword={auth.setShowPassword}
              loading={auth.loading}
              onSubmit={auth.handleLogin}
              onForgot={() => switchMode('forgot')}
            />
          )}

          {mode === 'signup' && (
            <SignupForm
              form={auth.signupForm}
              setForm={auth.setSignupForm}
              showPassword={auth.showPassword}
              setShowPassword={auth.setShowPassword}
              loading={auth.loading}
              onSubmit={auth.handleSignup}
            />
          )}

          {mode === 'verify_otp' && (
            <VerifyOTPForm
              maskedEmail={maskEmail(otpEmail)}
              otp={auth.otp}
              setOtp={auth.setOtp}
              loading={auth.loading}
              resendTimer={auth.resendTimer}
              onSubmit={auth.handleVerifyOtp}
              onResend={() => auth.handleResend('email_verification')}
              onBack={() => switchMode('login')}
            />
          )}

          {mode === 'forgot' && (
            <ForgotPasswordForm
              email={auth.otpEmail}
              setEmail={auth.setOtpEmail}
              loading={auth.loading}
              onSubmit={auth.handleForgotRequest}
              onBack={() => switchMode('login')}
            />
          )}

          {mode === 'reset_otp' && (
            <ResetPasswordForm
              maskedEmail={maskEmail(otpEmail)}
              otp={auth.otp}
              setOtp={auth.setOtp}
              newPassword={auth.newPassword}
              setNewPassword={auth.setNewPassword}
              loading={auth.loading}
              resendTimer={auth.resendTimer}
              onSubmit={auth.handleResetPassword}
              onResend={() => auth.handleResend('password_reset')}
              onBack={() => switchMode('login')}
            />
          )}
        </div>
      </div>

      {celebration.show && <BffSuccessAnimation message={celebration.message} />}
    </div>
  );
}
