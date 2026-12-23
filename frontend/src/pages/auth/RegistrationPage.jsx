import React, { useState } from 'react';
import { UserRound } from 'lucide-react';
import { BrandMark } from '../../components/common/BrandMark';

export function RegistrationPage({ initialProfile, onSubmit }) {
  const [studentName, setStudentName] = useState(initialProfile?.studentName || '');
  const submit = (event) => {
    event.preventDefault();
    if (!studentName.trim()) {
      alert('Please enter student name.');
      return;
    }
    onSubmit({ studentName: studentName.trim(), registeredAt: new Date().toISOString() });
  };
  return (
    <main className="registration-shell">
      <section className="registration-card">
        <BrandMark />
        <div className="registration-title">
          <p className="eyebrow">Student Registration</p>
          <h1>Start German A1 Computer-Based Practice</h1>
          <p>Enter the student name. Test instructions and paper content are shown in German.</p>
        </div>
        <form className="registration-form" onSubmit={submit}>
          <label>
            Student full name <span>*</span>
            <input value={studentName} onChange={(event) => setStudentName(event.target.value)} placeholder="Enter student name" autoFocus />
          </label>
          <button className="primary-button full-button" type="submit"><UserRound size={18} /> Continue to test</button>
        </form>
      </section>
    </main>
  );
}
