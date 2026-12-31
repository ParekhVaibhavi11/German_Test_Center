import { asyncHandler } from '../../../core/utils/asyncHandler.js';
import { Router } from 'express';
import { requireAuth, requireApproved, requireRole } from '../../../core/middleware/authMiddleware.js';
import {
  listLibrary,
  listLibraryCategories,
  bulkLibraryAction,
  getPaperDetails,
  updateDraftPaper,
  updatePaperDurations,
  validatePaper,
  publishPaper,
  unpublishPaper,
  archivePaper,
  unarchivePaper,
  deletePaper,
  getModuleQuestions,
  updateModuleQuestion,
  getPaperBundle,
  getModuleBundle,
  streamPaperAsset,
  updateModuleSection,
  upsertCorrection,
  deleteCorrection,
} from '../controllers/library.controller.js';
import { uploadMiddleware, uploadTestPackage } from '../controllers/upload.controller.js';

const router = Router();

router.use(requireAuth, requireApproved);

router.get('/categories', asyncHandler(listLibraryCategories));
router.get('/', asyncHandler(listLibrary));
router.post('/upload-test', requireRole('admin', 'teacher'), uploadMiddleware, asyncHandler(uploadTestPackage));
router.post('/bulk-action', requireRole('admin', 'teacher'), bulkLibraryAction);
router.get('/:id/details', requireRole('admin', 'teacher'), asyncHandler(getPaperDetails));
router.patch('/:id', requireRole('admin', 'teacher'), updateDraftPaper);
router.patch('/:id/durations', requireRole('admin', 'teacher'), updatePaperDurations);
router.post('/:id/validate', requireRole('admin', 'teacher'), validatePaper);
router.post('/:id/publish', requireRole('admin', 'teacher'), publishPaper);
router.post('/:id/unpublish', requireRole('admin', 'teacher'), unpublishPaper);
router.post('/:id/archive', requireRole('admin', 'teacher'), archivePaper);
router.post('/:id/unarchive', requireRole('admin', 'teacher'), unarchivePaper);
router.delete('/:id', requireRole('admin'), deletePaper);
router.get('/:id/questions/:module', requireRole('admin', 'teacher'), asyncHandler(getModuleQuestions));
router.put('/:id/questions/:module/:questionId', requireRole('admin', 'teacher'), updateModuleQuestion);
router.get('/:id/bundle', asyncHandler(getPaperBundle));
router.get('/:id/bundle/:module', requireRole('admin', 'teacher'), asyncHandler(getModuleBundle));
router.get('/:id/assets/*', streamPaperAsset);
router.put('/:id/sections/:module', requireRole('admin', 'teacher'), updateModuleSection);
router.put('/:id/corrections/:module/:questionId', requireRole('admin', 'teacher'), asyncHandler(upsertCorrection));
router.delete('/:id/corrections/:module/:questionId', requireRole('admin', 'teacher'), asyncHandler(deleteCorrection));

export default router;
