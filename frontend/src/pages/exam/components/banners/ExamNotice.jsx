import React, { useEffect, useState } from 'react';
import { Clock, X } from 'lucide-react';
import '../exam-presentation.css';

export default function ExamNotice() {
  const [message, setMessage] = useState('');
  useEffect(() => {
    const show = (event) => setMessage(event.detail);
    window.addEventListener('german-exam-notice', show);
    return () => window.removeEventListener('german-exam-notice', show);
  }, []);
  if (!message) return null;
  return (
    <div className="exam-notice reference-notice" role="status">
      <Clock size={18} aria-hidden="true" />
      <span>{message}</span>
      <button type="button" aria-label="Dismiss notice" onClick={() => setMessage('')}>
        <X size={16} />
      </button>
    </div>
  );
}
