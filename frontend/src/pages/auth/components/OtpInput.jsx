import React, { useRef, useEffect } from 'react';
import './OtpInput.css';

export default function OtpInput({
  value = '',
  onChange,
  onComplete,
  disabled = false,
  autoFocus = true,
  idPrefix = 'otp',
}) {
  const inputRefs = useRef([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] || '');

  useEffect(() => {
    if (autoFocus && inputRefs.current[0]) {
      inputRefs.current[0].focus();
    }
  }, [autoFocus]);

  const handleChange = (index, e) => {
    const cleanChars = e.target.value.replace(/\D/g, '');

    if (!cleanChars) {
      const nextValue = digits.map((d, i) => (i === index ? '' : d)).join('');
      onChange(nextValue);
      return;
    }

    if (cleanChars.length > 1) {
      const pasted = cleanChars.slice(0, 6);
      onChange(pasted);
      const nextFocus = Math.min(pasted.length, 5);
      inputRefs.current[nextFocus]?.focus();
      if (pasted.length === 6 && onComplete) onComplete(pasted);
      return;
    }

    const nextDigits = [...digits];
    nextDigits[index] = cleanChars[cleanChars.length - 1];
    const nextVal = nextDigits.join('');
    onChange(nextVal);

    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
    if (nextVal.length === 6 && onComplete) {
      onComplete(nextVal);
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pastedText = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pastedText) {
      onChange(pastedText);
      const focusIndex = Math.min(pastedText.length, 5);
      inputRefs.current[focusIndex]?.focus();
      if (pastedText.length === 6 && onComplete) {
        onComplete(pastedText);
      }
    }
  };

  return (
    <div className="otp-box-container" onPaste={handlePaste}>
      {digits.map((digit, idx) => (
        <input
          key={idx}
          id={`${idPrefix}-${idx}`}
          ref={(el) => {
            inputRefs.current[idx] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={1}
          value={digit}
          disabled={disabled}
          className={`otp-digit-box ${digit ? 'filled' : ''}`}
          onChange={(e) => handleChange(idx, e)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          onFocus={(e) => e.target.select()}
        />
      ))}
    </div>
  );
}
