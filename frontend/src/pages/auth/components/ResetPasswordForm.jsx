import React from 'react';
import { Lock } from 'lucide-react';
import OtpInput from './OtpInput.jsx';

export default function ResetPasswordForm({
  maskedEmail,
  alerts,
  otp,
  setOtp,
  newPassword,
  setNewPassword,
  loading,
  resendTimer,
  onSubmit,
  onResend,
  onBack,
}) {
  return (
    <form onSubmit={onSubmit}>
      <div className="auth-otp-shield">
        <Lock size={22} />
      </div>
      <h1 className="auth-title">Reset Password</h1>
      <p className="auth-subtitle">We&apos;ve sent a 6-digit OTP to {maskedEmail}</p>
      {alerts}

      <div className="auth-field">
        <label style={{ textAlign: 'center' }}>6-Digit OTP</label>
        <OtpInput value={otp} onChange={setOtp} disabled={loading} idPrefix="reset-otp" />
      </div>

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

      <button type="submit" className="auth-submit-btn" disabled={loading || otp.length < 6}>
        {loading ? 'Verifying...' : 'Reset Password'}
      </button>

      <div className="auth-otp-footer">
        <button
          type="button"
          className="auth-link-btn"
          disabled={resendTimer > 0}
          onClick={onResend}
        >
          {resendTimer > 0 ? `Resend Code (${resendTimer}s)` : 'Resend Code'}
        </button>
        <button type="button" className="auth-link-btn" onClick={onBack}>
          Back to Login
        </button>
      </div>
    </form>
  );
}
