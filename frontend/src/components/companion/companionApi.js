import { fetchMyAttempts } from '../../pages/exam/api/attemptsApi.js';

// What the student has finished, and their practice bands.
export async function loadStudy() {
  const data = await fetchMyAttempts();
  return {
    attempts: (data.attempts || []).map((attempt) => ({
      ...attempt,
      mode: attempt.mode === 'exam' ? 'test' : attempt.mode,
      modules: Array.isArray(attempt.modules) ? attempt.modules : [],
    })),
    bands: [],
  };
}

export async function loadReaction(attempt, results) {
  try {
    return 'rainbow';
  } catch {
    return 'rainbow'; // Finishing is still worth a rainbow when earlier results cannot be read.
  }
}
