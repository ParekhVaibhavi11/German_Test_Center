import React from 'react';
import './BffSuccessAnimation.css';

export default function BffSuccessAnimation({ message = 'Verified Successfully!' }) {
  return (
    <div className="bff-modal-backdrop" aria-live="polite" role="status">
      <div className="bff-modal-card">
        <div className="bff-card-ambient" />

        <div className="bff-loader-icon-wrap">
          <svg className="bff-loader-svg" viewBox="0 0 52 52">
            <circle
              className="bff-circle-track"
              cx="26"
              cy="26"
              r="23"
              fill="none"
              strokeWidth="3.5"
            />
            <circle
              className="bff-circle-spin"
              cx="26"
              cy="26"
              r="23"
              fill="none"
              strokeWidth="3.5"
            />
            <path
              className="bff-check-path"
              fill="none"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15 27.5l7.5 7.5 15-15"
            />
          </svg>
        </div>

        <div className="bff-brand-logo-wrap">
          <img
            src="/assets/bright-future-foundation-login.png"
            alt="Bright Future Foundation"
            className="bff-brand-logo-img"
            width="3530"
            height="974"
          />
        </div>

        <div className="bff-status-badge">
          <span className="bff-pulse-dot" />
          <span className="bff-status-msg">{message}</span>
        </div>
      </div>
    </div>
  );
}
