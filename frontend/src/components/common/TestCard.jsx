import React from 'react';
import { CheckCircle2 } from 'lucide-react';

export function TestCard({ icon, title, subtitle, text, onClick, status }) {
  const isLocked = Boolean(status);
  const statusText = status?.reason === 'timeExpired' ? 'Time Expired' : 'Submitted';

  return (
    <div className={`portal-module-card ${isLocked ? 'module-completed' : ''}`}>
      <div className="module-card-top">
        <div className="module-icon-wrap">{icon}</div>
        <div className="module-status-indicator">
          {isLocked ? (
            <span className="module-badge completed">
              <CheckCircle2 size={13} /> {statusText}
            </span>
          ) : (
            <span className="module-badge available">Ready to Start</span>
          )}
        </div>
      </div>

      <div className="module-card-body">
        <div className="module-card-heading">
          <h3>{title}</h3>
          <span className="module-card-german-sub">{subtitle}</span>
        </div>
        <p className="module-card-desc">{text}</p>
      </div>

      <div className="module-card-footer">
        <button
          type="button"
          className={isLocked ? 'module-start-btn locked' : 'module-start-btn active'}
          onClick={onClick}
          disabled={isLocked}
        >
          {isLocked ? 'Module Completed' : 'Start Module →'}
        </button>
      </div>
    </div>
  );
}
