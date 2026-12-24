import { useState } from 'react';
import { attemptService } from '../../../services/attemptService.js';
import { testService } from '../../../services/testService.js';
import { useExamAttempt } from './useExamAttempt.js';
import { useExamSubmission } from './useExamSubmission.js';

export function useExamFlow(authUser) {
  const [studentProfile, setStudentProfile] = useState(() => attemptService.getProfile());
  const [screen, setScreen] = useState('select');
  const [pendingModule, setPendingModule] = useState(null);
  const [initialTestId] = useState(() => attemptService.getSelectedTestId());
  const [currentTest, setCurrentTest] = useState(null);
  const [loadingTestId, setLoadingTestId] = useState(null);
  const [moduleStatuses, setModuleStatuses] = useState({});
  const [examFlow, setExamFlow] = useState(null);
  const [nextModule, setNextModule] = useState(null);
  const [portalSection, setPortalSection] = useState('practice');
  const [portalReturnKey, setPortalReturnKey] = useState(0);
  const { activeAttempt, setActiveAttempt, startAttempt, handleExamWarning } = useExamAttempt();
  const {
    completedAttempt, submissionError, isSubmitting, completeModule,
    retrySubmission, clearSubmissionError, resetSubmission,
  } = useExamSubmission({
    currentTest, examFlow, studentProfile, authUser, activeAttempt, setActiveAttempt,
    setModuleStatuses, setExamFlow, setNextModule, setScreen,
  });

  const returnToPortal = (target) => {
    setPortalSection(target);
    setPortalReturnKey((k) => k + 1);
    setActiveAttempt(null);
    setExamFlow(null);
    setPendingModule(null);
    setNextModule(null);
    setScreen('select');
  };

  const exitToLibrary = () => returnToPortal(examFlow?.mode === 'exam' ? 'assigned' : 'practice');
  const returnFromResult = () => {
    resetSubmission();
    returnToPortal('practice');
  };

  const startSelectedTest = async (testId, targetModule = null, options = {}) => {
    setLoadingTestId(testId);
    try {
      const loaded = await testService.getTestById(testId);
      attemptService.saveSelectedTestId(testId);
      setCurrentTest(loaded);
      setModuleStatuses(attemptService.getModuleStatuses(loaded));
      resetSubmission();
      setNextModule(null);

      const mode = options?.mode || 'practice';
      const sessionId = options?.sessionId || null;

      // Build ordered sequence: listening -> reading -> writing -> any extra modules (e.g., grammar)
      const preferredOrder = ['listening', 'reading', 'writing'];
      const available = (loaded.modules || []).filter((m) => Boolean(loaded[m]));
      const ordered = [
        ...preferredOrder.filter((m) => available.includes(m)),
        ...available.filter((m) => !preferredOrder.includes(m)),
      ];
      const sequence = targetModule && available.includes(targetModule) ? [targetModule] : ordered;

      setExamFlow({
        mode,
        sessionId,
        sessionTitle: options?.sessionTitle || null,
        sessionDurationMinutes: options?.sessionDurationMinutes || null,
        batchName: options?.batchName || null,
        sequence,
        index: 0,
      });

      // For practice mode, start/resume DB attempt immediately; for exam mode, start when student clicks Start Exam on instructions
      if (mode !== 'exam') {
        await startAttempt(testId, sessionId, mode);
      } else {
        setActiveAttempt(null);
      }

      const effectiveProfile =
        studentProfile ||
        (authUser?.role === 'student'
          ? { name: authUser.name, email: authUser.email, mobile: authUser.mobile || '' }
          : null);

      if (effectiveProfile && !studentProfile) {
        attemptService.saveProfile(effectiveProfile);
        setStudentProfile(effectiveProfile);
      }

      if (!effectiveProfile) {
        setScreen('registration');
      } else if (mode === 'exam') {
        // Keep pendingModule null for full tests so TestInstructionsPage shows ALL modules & total JSON duration
        setPendingModule(targetModule && available.includes(targetModule) ? targetModule : null);
        setScreen('instructions');
      } else {
        const firstPracticeMod =
          targetModule && available.includes(targetModule) ? targetModule : ordered[0];
        setPendingModule(null);
        setScreen(firstPracticeMod && loaded[firstPracticeMod] ? firstPracticeMod : 'home');
      }
    } catch (error) {
      console.error(error);
      attemptService.clearSelectedTestId();
      alert('Could not load this test. Please check the test files.');
    } finally {
      setLoadingTestId(null);
    }
  };

  const saveProfile = (profile) => {
    attemptService.saveProfile(profile);
    setStudentProfile(profile);
    if (examFlow?.sequence?.length) {
      if (examFlow.mode === 'exam') {
        setPendingModule(null);
        setScreen('instructions');
      } else {
        const firstMod = examFlow.sequence[0];
        setPendingModule(null);
        setScreen(firstMod && currentTest?.[firstMod] ? firstMod : 'home');
      }
    } else {
      setScreen('home');
    }
  };

  const updateProfile = (user) => {
    if (user?.role !== 'student') return;
    const profile = { name: user.name, email: user.email, mobile: user.mobile || '' };
    attemptService.saveProfile(profile);
    setStudentProfile(profile);
  };

  const proceed = async () => {
    const firstMod = pendingModule || examFlow?.sequence?.[0] || null;
    if (examFlow?.mode === 'exam' && currentTest?.id) {
      await startAttempt(currentTest.id, examFlow.sessionId || null, 'exam');
    }
    if (firstMod && currentTest[firstMod]) setScreen(firstMod);
    else exitToLibrary();
  };

  const startNext = () => {
    setScreen(nextModule);
    setNextModule(null);
  };

  return {
    screen, setScreen, studentProfile, pendingModule, initialTestId, currentTest, loadingTestId,
    moduleStatuses, activeAttempt, completedAttempt, submissionError, isSubmitting, examFlow,
    nextModule, portalSection, portalReturnKey, startSelectedTest, saveProfile, updateProfile,
    proceed, startNext, exitToLibrary, returnFromResult, handleExamWarning, completeModule,
    retrySubmission, clearSubmissionError,
  };
}
