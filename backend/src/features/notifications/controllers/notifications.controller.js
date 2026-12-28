import { asyncHandler } from '../../../core/utils/asyncHandler.js';
import * as service from '../services/notifications.service.js';

export const list = asyncHandler(async (req, res) => {
  const result = await service.getNotificationsForActor(req.user);
  res.json(result);
});

export const create = asyncHandler(async (req, res) => {
  const notification = await service.sendNotification(req.user, req.body);
  res.status(201).json({ notification });
});

export const markOneRead = asyncHandler(async (req, res) => {
  await service.markRead(req.user, Number(req.params.id));
  res.json({ ok: true });
});

export const markAllRead = asyncHandler(async (req, res) => {
  await service.markAllRead(req.user);
  res.json({ ok: true });
});

export const dismissOne = asyncHandler(async (req, res) => {
  await service.dismissOne(req.user, Number(req.params.id));
  res.json({ ok: true });
});

export const dismissAll = asyncHandler(async (req, res) => {
  await service.dismissAll(req.user);
  res.json({ ok: true });
});

export const confirmOne = asyncHandler(async (req, res) => {
  await service.confirmOne(req.user, Number(req.params.id));
  res.json({ ok: true });
});

export const remove = asyncHandler(async (req, res) => {
  await service.removeNotification(req.user, Number(req.params.id));
  res.json({ ok: true });
});
