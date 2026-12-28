import { loadTest, testsIndex } from './loadTest';

/**
 * Service facade for test catalog and test data loading.
 */
export const testService = {
  getAvailableTests: () => testsIndex,
  getTestById: (testId, attemptId) => loadTest(testId, attemptId)
};
