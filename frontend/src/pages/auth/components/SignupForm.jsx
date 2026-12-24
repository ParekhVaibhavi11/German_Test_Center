import React from 'react';
import { Eye, EyeOff } from 'lucide-react';

export default function SignupForm({
  form,
  setForm,
  showPassword,
  setShowPassword,
  loading,
  onSubmit,
}) {
  return (
    <form onSubmit={onSubmit}>
      <div className="auth-grid-2">
        <div className="auth-field">
          <label>Username *</label>
          <input
            className="auth-input"
            type="text"
            placeholder="Unique username"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            required
          />
        </div>
        <div className="auth-field">
          <label>Full Name *</label>
          <input
            className="auth-input"
            type="text"
            placeholder="Your full name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
        </div>
        <div className="auth-field">
          <label>Email Address *</label>
          <input
            className="auth-input"
            type="email"
            placeholder="name@example.com"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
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
            value={form.mobile}
            onChange={(e) =>
              setForm({
                ...form,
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
            value={form.qualification}
            onChange={(e) => setForm({ ...form, qualification: e.target.value })}
          />
        </div>
        <div className="auth-field">
          <label>Password *</label>
          <div className="auth-input-wrap">
            <input
              className="auth-input"
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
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
          <div className="auth-hint">
            Min 8 chars, 1 uppercase, 1 lowercase, 1 number
          </div>
        </div>
      </div>

      <button type="submit" className="auth-submit-btn" disabled={loading}>
        {loading ? 'Sending OTP...' : 'Sign Up'}
      </button>
    </form>
  );
}
