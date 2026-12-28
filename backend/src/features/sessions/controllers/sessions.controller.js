import { asyncHandler } from '../../../core/utils/asyncHandler.js';
import * as service from '../services/sessions.service.js';

export const listBatches = asyncHandler(async (req, res) => {
  const result = await service.listBatchesForUser(req.user, req.query);
  res.json(result);
});

export const getBatchSessions = asyncHandler(async (req, res) => {
  const result = await service.getBatchSessionsForUser(
    req.user,
    Number(req.params.batchId),
    req.query
  );
  res.json(result);
});

export const createSession = asyncHandler(async (req, res) => {
  const result = await service.scheduleExamSession(req.user, req.body);
  res.status(201).json(result);
});

export const cancelSession = asyncHandler(async (req, res) => {
  const result = await service.cancelExamSession(req.user, Number(req.params.sessionId));
  res.json(result);
});

export const updateSession = asyncHandler(async (req, res) => {
  const result = await service.updateExamSession(req.user, Number(req.params.sessionId), req.body);
  res.json(result);
});

export const deleteSession = asyncHandler(async (req, res) => {
  const result = await service.deleteExamSessionPermanently(req.user, Number(req.params.sessionId));
  res.json(result);
});

export const listStudentSessions = asyncHandler(async (req, res) => {
  const result = await service.listStudentAssignedSessions(req.user);
  res.json(result);
});

export const getSessionParticipants = asyncHandler(async (req, res) => {
  const result = await service.getSessionParticipantsForUser(
    req.user,
    Number(req.params.sessionId),
    req.query
  );
  res.json(result);
});

export const getParticipantResult = asyncHandler(async (req, res) => {
  const result = await service.getParticipantResultForUser(
    req.user,
    Number(req.params.sessionId),
    Number(req.params.studentId)
  );
  res.json(result);
});
