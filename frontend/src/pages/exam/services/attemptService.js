import { storageAdapter } from '../../../services/adapters/storageAdapter';

/**
 * Service facade for candidate attempts, profiles, answers, and completion statuses.
 */
export const attemptService = {
  getProfile: () => storageAdapter.getProfile(),
  saveProfile: (profile) => storageAdapter.saveProfile(profile),

  getSelectedTestId: () => storageAdapter.getSelectedTestId(),
  saveSelectedTestId: (testId) => storageAdapter.saveSelectedTestId(testId),
  clearSelectedTestId: () => storageAdapter.clearSelectedTestId(),

  getModuleAnswers: (test) => storageAdapter.getModuleAnswers(test),
  saveModuleAnswers: (test, answers) => storageAdapter.saveModuleAnswers(test, answers),
  clearModuleAnswers: (test) => storageAdapter.clearModuleAnswers(test),

  getWritingResponses: (test) => storageAdapter.getWritingResponses(test),
  saveWritingResponses: (test, responses) => storageAdapter.saveWritingResponses(test, responses),
  clearWritingResponses: (test) => storageAdapter.clearWritingResponses(test),

  getModuleStatuses: (test) => storageAdapter.getModuleStatuses(test),
  saveModuleStatuses: (test, statuses) => storageAdapter.saveModuleStatuses(test, statuses)
};
