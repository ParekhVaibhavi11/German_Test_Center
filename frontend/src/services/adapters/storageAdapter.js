import {
  PROFILE_KEY,
  SELECTED_TEST_KEY,
  answerStorageKey,
  getSavedJson,
  moduleStatusStorageKey,
  removeSavedJson,
  saveJson,
  writingStorageKey
} from '../../utils/storage';

/**
 * Storage adapter abstracting localStorage operations.
 * Allows seamless transition to future backend API endpoints without breaking frontend components.
 */
export const storageAdapter = {
  getProfile: () => getSavedJson(PROFILE_KEY, null),
  saveProfile: (profile) => saveJson(PROFILE_KEY, profile),

  getSelectedTestId: () => getSavedJson(SELECTED_TEST_KEY, null),
  saveSelectedTestId: (testId) => saveJson(SELECTED_TEST_KEY, testId),
  clearSelectedTestId: () => removeSavedJson(SELECTED_TEST_KEY),

  getModuleAnswers: (test) => getSavedJson(answerStorageKey(test), {}),
  saveModuleAnswers: (test, answers) => saveJson(answerStorageKey(test), answers),
  clearModuleAnswers: (test) => removeSavedJson(answerStorageKey(test)),

  getWritingResponses: (test) => getSavedJson(writingStorageKey(test), { part1: {}, part2: '', letters: {} }),
  saveWritingResponses: (test, responses) => saveJson(writingStorageKey(test), responses),
  clearWritingResponses: (test) => removeSavedJson(writingStorageKey(test)),

  getModuleStatuses: (test) => getSavedJson(moduleStatusStorageKey(test), {}),
  saveModuleStatuses: (test, statuses) => saveJson(moduleStatusStorageKey(test), statuses)
};
