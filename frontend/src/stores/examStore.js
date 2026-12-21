import { create } from 'zustand';

export const useExamStore = create((set) => ({
  currentTest: null,
  moduleStatuses: {},
  setCurrentTest: (currentTest) => set({ currentTest }),
  setModuleStatuses: (moduleStatuses) => set({ moduleStatuses }),
  resetExamSession: () => set({ currentTest: null, moduleStatuses: {} }),
}));
