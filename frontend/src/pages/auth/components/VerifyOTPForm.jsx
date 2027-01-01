import React from 'react';
import { ShieldCheck } from 'lucide-react';
import OtpInput from './OtpInput.jsx';

const OTP_COPY_BY_ROLE = {
  admin: {
    title: 'Admin 2FA',
    label: 'Admin OTP',
    submit: 'Complete Login',
  },
  teacher: {
    title: 'Staff 2FA',
    label: 'Staff OTP',
    submit: 'Complete Login',
  },
  default: {
    title: 'Email Verification',
    label: '6-Digit OTP',
    submit: 'Verify & Continue',
  },
};

export default function VerifyOTPForm({
  maskedEmail,
  otpRole,
  alerts,
  otp,
  setOtp,
  loading,
  resendTimer,
  onSubmit,
  onResend,
  onBack,
}) {
  const copy = OTP_COPY_BY_ROLE[otpRole] || OTP_COPY_BY_ROLE.default;

  return (
    <form onSubmit={onSubmit}>
      <div className="auth-otp-shield">
        <ShieldCheck size={24} />
      </div>
      <h1 className="auth-title">{copy.title}</h1>
      <p className="auth-subtitle">We&apos;ve sent a 6-digit OTP to {maskedEmail}</p>
      {alerts}

      <div className="auth-field">
        <label style={{ textAlign: 'center' }}>{copy.label}</label>
        <OtpInput
          value={otp}
          onChange={setOtp}
          onComplete={(code) => {
            if (!loading) onSubmit(null, code);
          }}
          disabled={loading}
          idPrefix="verify-otp"
        />
      </div>

      <button type="submit" className="auth-submit-btn" disabled={loading || otp.length < 6}>
        {loading ? 'Verifying...' : copy.submit}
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
