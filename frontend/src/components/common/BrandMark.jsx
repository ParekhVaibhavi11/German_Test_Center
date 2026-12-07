import React from 'react';
import { BRAND_LOGO } from '../../app/config';

export function BrandMark({ compact = false }) {
  return (
    <div className={compact ? 'brand-mark compact' : 'brand-mark'}>
      <img src={BRAND_LOGO} alt="Bright Future Foundation logo" />
      {!compact && (
        <div>
          <strong>Bright Future Foundation</strong>
          <span>German Language Assessment Portal</span>
        </div>
      )}
    </div>
  );
}
