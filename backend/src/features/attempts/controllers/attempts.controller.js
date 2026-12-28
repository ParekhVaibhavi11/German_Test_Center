import { asyncHandler } from '../../../core/utils/asyncHandler.js';
import * as service from '../services/attempts.service.js';

export const startAttempt = asyncHandler(async (req, res) => {
  const result = await service.startOrResumeAttempt(req.user, req.body);
  res.status(result.resumed ? 200 : 201).json(result);
});

export const submitModule = asyncHandler(async (req, res) => {
  const result = await service.submitModuleForAttempt(
    req.user,
    Number(req.params.attemptId),
    req.body
  );
  res.json(result);
});

export const listMyAttempts = asyncHandler(async (req, res) => {
  const result = await service.listMyAttempts(req.user);
  res.json(result);
});

export const listAllAttempts = asyncHandler(async (req, res) => {
  const result = await service.listAllAttemptsForRole(req.user);
  res.json(result);
});

export const getAttempt = asyncHandler(async (req, res) => {
  const result = await service.getAttemptDetail(req.user, Number(req.params.attemptId));
  res.json(result);
});

export const getReviewQueue = asyncHandler(async (req, res) => {
  const result = await service.getWritingReviewQueue(req.user, req.query);
  res.json(result);
});

export const gradeWriting = asyncHandler(async (req, res) => {
  const result = await service.gradeWritingSubmission(
    req.user,
    Number(req.params.attemptId),
    req.body
  );
  res.json(result);
});

export const recordWarning = asyncHandler(async (req, res) => {
  const result = await service.recordAttemptWarning(
    req.user,
    Number(req.params.attemptId),
    req.body
  );
  res.json(result);
});

export const getHistory = asyncHandler(async (req, res) => {
  const result = await service.getAttemptsHistory(req.user, req.query);
  res.json(result);
});

export const getAnalysis = asyncHandler(async (req, res) => {
  const result = await service.getAttemptsAnalysis(req.user, req.query);
  res.json(result);
});

export const getExamTrend = asyncHandler(async (req, res) => {
  const result = await service.getExamTrend(req.user, req.query);
  res.json(result);
});

export const gradeSpeaking = asyncHandler(async (req, res) => {
  const result = await service.gradeSpeakingSubmission(
    req.user,
    Number(req.params.attemptId),
    req.body
  );
  res.json(result);
});

export const getAttemptPaper = asyncHandler(async (req, res) => {
  res.json(await service.getAttemptPaper(req.user, req.params.attemptId));
});

export const getRevision = asyncHandler(async (req, res) => {
  const result = await service.getAttemptRevision(req.user, Number(req.params.attemptId));
  res.json(result);
});

export const revealRevision = asyncHandler(async (req, res) => {
  const result = await service.revealRevisionQuestion(
    req.user,
    Number(req.params.attemptId),
    req.body
  );
  res.json(result);
});

export const saveRevision = asyncHandler(async (req, res) => {
  const result = await service.saveAttemptRevision(
    req.user,
    Number(req.params.attemptId),
    req.body
  );
  res.json(result);
});
