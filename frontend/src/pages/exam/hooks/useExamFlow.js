import { useRef, useState } from 'react';
import { attemptService } from '../services/attemptService.js';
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
  const launch = useRef(null);
  const [isStarting, setIsStarting] = useState(false);
  const [startError, setStartError] = useState(null);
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
    launch.current = null;
    setIsStarting(false);
    setStartError(null);
    resetSubmission();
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
    returnToPortal('practice');
  };

  const startSelectedTest = async (testId, targetModule = null, options = {}) => {
    const request = {};
    launch.current = request;
    setIsStarting(false);
    setStartError(null);
    setActiveAttempt(null);
    setLoadingTestId(testId);
    try {
      let loaded = await testService.getTestById(testId);
      if (launch.current !== request) return;
      attemptService.saveSelectedTestId(testId);
      setCurrentTest(loaded);
      setModuleStatuses(attemptService.getModuleStatuses(loaded));
      resetSubmission();
      setNextModule(null);

      const mode = options?.mode || 'practice';
      const sessionId = options?.sessionId || null;

      let attempt = null;
      if (mode === 'practice') {
        attempt = await startAttempt(testId, null, mode, targetModule);
        if (launch.current !== request) return;
        if (!attempt?.id || attempt.mode !== mode || attempt.paper_id !== testId ||
            attempt.user_id !== authUser.id || attempt.status !== 'in_progress') {
          throw new Error('Practice start could not be confirmed.');
        }
        loaded = await testService.getTestById(testId, attempt.id);
        if (launch.current !== request) return;
        setCurrentTest(loaded);
        setActiveAttempt(attempt);
      }
      const available = loaded.config?.sections ?? loaded.modules;
      const sequence = targetModule && available.includes(targetModule) ? [targetModule] : available;
      const index = sequence.findIndex(key => !attempt?.responses_json?.[key]?.submittedAt);
      if (index < 0) throw new Error('No unfinished modules.');
      setExamFlow({
        attemptId: attempt?.id,
        mode,
        paperId: testId,
        sessionId,
        sessionTitle: options?.sessionTitle || null,
        sessionDurationMinutes: options?.sessionDurationMinutes || null,
        batchName: options?.batchName || null,
        sequence,
        index,
      });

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
        const firstExamMod = sequence[index];
        setPendingModule(null);
        setNextModule(firstExamMod || null);
        setScreen(firstExamMod ? 'transition' : 'home');
      } else {
        const firstPracticeMod = sequence[index];
        setPendingModule(null);
        setNextModule(firstPracticeMod && loaded[firstPracticeMod] ? firstPracticeMod : null);
        setScreen(firstPracticeMod && loaded[firstPracticeMod] ? 'transition' : 'home');
      }
    } catch (error) {
      if (launch.current !== request) return;
      console.error(error);
      attemptService.clearSelectedTestId();
      alert(error.message || 'Could not load this test.');
    } finally {
      if (launch.current === request) setLoadingTestId(null);
    }
  };

  const saveProfile = (profile) => {
    attemptService.saveProfile(profile);
    setStudentProfile(profile);
    if (examFlow?.sequence?.length) {
      const firstMod = examFlow.sequence[examFlow.index ?? 0] || examFlow.sequence[0];
      setPendingModule(null);
      if (examFlow.mode === 'exam') {
        setNextModule(firstMod || null);
        setScreen(firstMod ? 'transition' : 'home');
      } else {
        setNextModule(firstMod && currentTest?.[firstMod] ? firstMod : null);
        setScreen(firstMod && currentTest?.[firstMod] ? 'transition' : 'home');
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
    const request = launch.current;
    if (!request || request.busy || screen !== 'transition' || examFlow?.mode !== 'exam') return;
    request.busy = true;
    setIsStarting(true);
    setStartError(null);
    setActiveAttempt(null);
    try {
      const { paperId, sessionId } = examFlow;
      if (!sessionId || !examFlow.sequence.length) throw new Error('No available session or modules.');
      const attempt = await startAttempt(paperId, sessionId, 'exam');
      if (launch.current !== request) return;
      if (!Number.isInteger(attempt?.id) || attempt.id <= 0 || attempt.mode !== 'exam' ||
          attempt.user_id !== authUser.id || attempt.session_id !== sessionId ||
          attempt.paper_id !== paperId || attempt.status !== 'in_progress') {
        throw new Error('Exam start could not be confirmed.');
      }
      const frozen = await testService.getTestById(paperId, attempt.id);
      if (launch.current !== request) return;
      const sequence = frozen.config?.sections ?? frozen.modules;
      const index = sequence.findIndex(key => !attempt.responses_json?.[key]?.submittedAt);
      if (index < 0) throw new Error('No unfinished modules. Please contact your teacher.');
      setActiveAttempt(attempt);
      setCurrentTest(frozen);
      setExamFlow({ ...examFlow, sequence, index, attemptId: attempt.id });
      setNextModule(null);
      setScreen(sequence[index]);
    } catch (error) {
      if (launch.current !== request) return;
      setStartError({
        message: error.message || 'Could not start the exam.',
        retryable: ![400, 401, 403, 404, 409].includes(error.status),
      });
    } finally {
      if (launch.current === request) {
        request.busy = false;
        setIsStarting(false);
      }
    }
  };

  const startNext = () => {
    setScreen(nextModule);
    setNextModule(null);
  };

  return {
    screen, setScreen, studentProfile, pendingModule, initialTestId, currentTest, loadingTestId,
    moduleStatuses, activeAttempt, completedAttempt, submissionError, isSubmitting, examFlow,
    nextModule, portalSection, portalReturnKey, startSelectedTest, saveProfile, updateProfile,
    proceed, isStarting, startError, startNext, exitToLibrary, returnFromResult, handleExamWarning, completeModule,
    retrySubmission, clearSubmissionError,
  };
}
