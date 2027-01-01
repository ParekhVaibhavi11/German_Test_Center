import React from 'react';

export default function ForgotPasswordForm({ email, setEmail, alerts, loading, onSubmit, onBack }) {
  return (
    <form onSubmit={onSubmit}>
      <h1 className="auth-title">Forgot Password</h1>
      <p className="auth-subtitle">
        Enter your registered email to receive a 6-digit reset OTP.
      </p>
      {alerts}
      <div className="auth-field">
        <label>Email Address</label>
        <input
          className="auth-input"
          type="email"
          placeholder="student@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
      </div>
      <button type="submit" className="auth-submit-btn" disabled={loading}>
        {loading ? 'Sending OTP...' : 'Send 6-Digit OTP'}
      </button>
      <div className="auth-otp-footer">
        <button type="button" className="auth-link-btn" onClick={onBack}>
          Back to Login
        </button>
      </div>
    </form>
  );
}
