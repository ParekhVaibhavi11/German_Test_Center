import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/authMiddleware.js';
import {
  listLibrary,
  getPaperDetails,
  updateDraftPaper,
  validatePaper,
  publishPaper,
  archivePaper,
  upsertCorrection,
  deleteCorrection,
} from './library.controller.js';

const router = Router();

router.use(requireAuth);

router.get('/', listLibrary);
router.get('/:id/details', requireRole('admin', 'teacher'), getPaperDetails);
router.patch('/:id', requireRole('admin', 'teacher'), updateDraftPaper);
router.post('/:id/validate', requireRole('admin', 'teacher'), validatePaper);
router.post('/:id/publish', requireRole('admin', 'teacher'), publishPaper);
router.post('/:id/archive', requireRole('admin', 'teacher'), archivePaper);
router.put('/:id/corrections/:module/:questionId', requireRole('admin', 'teacher'), upsertCorrection);
router.delete('/:id/corrections/:module/:questionId', requireRole('admin', 'teacher'), deleteCorrection);

export default router;
